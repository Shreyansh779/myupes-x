import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, EP, GATEWAY } from './endpoints';

/**
 * Native auth — mirrors the original MyUPES app exactly (no WebView, no secrets):
 *  login  -> POST sso/api/account/oauth2/token  (x-applicationname: oneportal, x-requestfrom: mobile)
 *  data   -> apigateway/<path>                   (x-applicationname: connectportal, x-requestfrom: mobile, x-studentUniqueId)
 */

export interface Session {
  token: string;
  refresh: string | null;
  studentId: string; // GUID
  userId: string | null; // numeric, for notifications
}

const K = 'myupesx.session';
let cache: Session | null = null;

export const sessionStore = {
  async get(): Promise<Session | null> {
    if (cache) return cache;
    try {
      const raw = await AsyncStorage.getItem(K);
      cache = raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      cache = null;
    }
    return cache;
  },
  async set(s: Session) {
    cache = s;
    await AsyncStorage.setItem(K, JSON.stringify(s));
  },
  async patch(p: Partial<Session>) {
    const s = (await this.get()) ?? ({} as Session);
    await this.set({ ...s, ...p });
  },
  async clear() {
    cache = null;
    await AsyncStorage.removeItem(K);
  },
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const TIMEOUT = 20000;

function withTimeout(ms: number) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return { signal: ctl.signal, done: () => clearTimeout(t) };
}

async function dataHeaders(): Promise<Record<string, string>> {
  const s = await sessionStore.get();
  const h: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'x-applicationname': 'connectportal',
    'x-requestfrom': 'mobile',
  };
  if (s?.token) h.Authorization = `Bearer ${s.token}`;
  if (s?.studentId) h['x-studentUniqueId'] = s.studentId;
  return h;
}

/** Call a gateway endpoint (BASE + apigateway/ + path), with one refresh retry on 401. */
export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; timeout?: number; retry?: boolean } = {},
): Promise<T> {
  const t = withTimeout(opts.timeout ?? TIMEOUT);
  try {
    const res = await fetch(BASE_URL + GATEWAY + path, {
      method: opts.method ?? 'GET',
      headers: await dataHeaders(),
      body: opts.body != null ? JSON.stringify(opts.body) : undefined,
      signal: t.signal,
    });
    if (res.status === 401 && opts.retry !== false && (await tryRefresh())) {
      return api<T>(path, { ...opts, retry: false });
    }
    if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status} on ${path}`);
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  } finally {
    t.done();
  }
}

// --- Auth ---

async function raw(path: string, init: RequestInit & { timeout?: number } = {}) {
  const { timeout = TIMEOUT, ...rest } = init;
  const t = withTimeout(timeout);
  try {
    return await fetch(BASE_URL + path, { ...rest, signal: t.signal });
  } finally {
    t.done();
  }
}

/** Recursively find the first non-empty string value whose key matches `re`. */
function deepFindStr(obj: any, re: RegExp, depth = 0): string | null {
  if (!obj || typeof obj !== 'object' || depth > 6) return null;
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'string' && v && re.test(k)) return v;
  }
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (v && typeof v === 'object') {
      const r = deepFindStr(v, re, depth + 1);
      if (r) return r;
    }
  }
  return null;
}

/** Native login, exactly like the original app. Throws ApiError on bad creds. */
export async function login(userId: string, password: string): Promise<void> {
  const res = await raw(EP.token, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-applicationname': 'oneportal',
      'x-requestfrom': 'mobile',
    },
    body: JSON.stringify({ UserId: userId.trim(), Password: password, Captcha: '-' }),
  });
  const data = await res.json().catch(() => ({}));
  // Token may be top-level (access_token) or nested (e.g. Item.access_token / AccessToken).
  const token = deepFindStr(data, /^access[_]?token$/i) ?? deepFindStr(data, /access.?token/i);
  const refresh = deepFindStr(data, /^refresh[_]?token$/i) ?? deepFindStr(data, /refresh.?token/i);
  if (!res.ok || !token) {
    throw new ApiError(res.status, data?.Message ?? data?.message ?? 'Please check your email / ID and password.');
  }
  await sessionStore.set({ token, refresh: refresh ?? null, studentId: '', userId: null });
  await bootstrap();
}

/** After login, fetch the student's GUID + numeric UserId and store them. */
async function bootstrap(): Promise<void> {
  try {
    const r = await api<any>(EP.studentLoginBasicInfo, { retry: false });
    const it = r?.Items?.[0] ?? r?.Item;
    if (it) {
      await sessionStore.patch({
        studentId: String(it.StudentId ?? it.GlobalId ?? ''),
        userId: it.UserId != null ? String(it.UserId) : null,
      });
    }
  } catch {
    /* non-fatal; screens still render with demo fallback */
  }
}

async function tryRefresh(): Promise<boolean> {
  const s = await sessionStore.get();
  if (!s?.refresh) return false;
  try {
    const res = await raw(EP.refreshToken, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-applicationname': 'oneportal',
        'x-requestfrom': 'mobile',
      },
      body: JSON.stringify({ refresh_token: s.refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data?.access_token) return false;
    await sessionStore.patch({ token: data.access_token, refresh: data.refresh_token ?? s.refresh });
    return true;
  } catch {
    return false;
  }
}

export async function forgotPassword(userId: string): Promise<void> {
  await raw(EP.forgotPassword, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-applicationname': 'oneportal', 'x-requestfrom': 'mobile' },
    body: JSON.stringify({ UserId: userId }),
  }).catch(() => {});
}

export async function hasSession(): Promise<boolean> {
  return !!(await sessionStore.get())?.token;
}

/** Verify the stored token still works. Clears it on 401/403 so the app can
 *  fall back to the login screen instead of a blank, unauthorized session.
 *  On a transient/network error the session is kept. */
export async function validateSession(): Promise<boolean> {
  const s = await sessionStore.get();
  if (!s?.token) return false;
  try {
    await api(EP.studentLoginBasicInfo, { timeout: 10000 });
    return true;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      await sessionStore.clear();
      return false;
    }
    return true;
  }
}

export async function logout() {
  const s = await sessionStore.get();
  if (s?.refresh) {
    await raw(EP.logout, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${s.token}`,
        'x-applicationname': 'oneportal',
        'x-requestfrom': 'mobile',
      },
      body: JSON.stringify({ refresh_token: s.refresh }),
      timeout: 5000,
    }).catch(() => {});
  }
  await sessionStore.clear();
}
