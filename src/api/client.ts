import AsyncStorage from '@react-native-async-storage/async-storage';
import { emitSessionExpired } from './diag';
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
    if (res.status === 401 && opts.retry !== false) {
      if (await tryRefresh()) return api<T>(path, { ...opts, retry: false });
      // Token is dead and can't be refreshed -> back to the login screen.
      await sessionStore.clear();
      emitSessionExpired();
    }
    const text = await res.text();
    if (!res.ok) {
      let msg = '';
      try {
        const j = JSON.parse(text);
        msg = j?.Message ?? j?.message ?? j?.title ?? '';
      } catch {
        msg = text.slice(0, 120);
      }
      throw new ApiError(res.status, `HTTP ${res.status} on ${path}${msg ? ` — ${msg}` : ''}`);
    }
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
  // Byte-for-byte what the original app sends (postUsingUrlEncoded in the
  // decompiled bundle): JSON string body with a form-urlencoded content type.
  const res = await raw(EP.token, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'x-applicationname': 'oneportal',
      'x-requestfrom': 'mobile',
    },
    body: JSON.stringify({ UserId: userId.replace(/\s/g, ''), Password: password, Captcha: '-' }),
  });
  const data = await res.json().catch(() => ({}));
  // Original reads Item.Identity.AccessToken / RefreshToken and Item.UserInfo.UserId.
  const id = data?.Item?.Identity;
  const token = id?.AccessToken ?? deepFindStr(data, /^access[_]?token$/i);
  const refresh = id?.RefreshToken ?? deepFindStr(data, /^refresh[_]?token$/i);
  const uid = data?.Item?.UserInfo?.UserId;
  if (!res.ok || !token) {
    throw new ApiError(res.status, data?.Message ?? data?.message ?? 'Please check your email / ID and password.');
  }
  await sessionStore.set({ token, refresh: refresh ?? null, studentId: '', userId: uid != null ? String(uid) : null });
  await bootstrap();
}

/** Fetch the student's GUID + numeric UserId and store them. Returns the GUID. */
export async function bootstrap(): Promise<string> {
  try {
    const r = await api<any>(EP.studentLoginBasicInfo, { retry: false });
    const it = r?.Items?.[0] ?? r?.Item;
    if (it) {
      const studentId = String(it.StudentId ?? it.GlobalId ?? '');
      const s = await sessionStore.get();
      await sessionStore.patch({
        studentId,
        userId: it.UserId != null ? String(it.UserId) : (s?.userId ?? null),
      });
      return studentId;
    }
  } catch {
    /* retried lazily by services when the GUID is missing */
  }
  return '';
}

async function tryRefresh(): Promise<boolean> {
  const s = await sessionStore.get();
  if (!s?.refresh) return false;
  try {
    // Original: connectportal headers, body {ClientId, ClientSecret, RefreshToken};
    // the mobile app never actually has ClientId/Secret, so only RefreshToken is sent.
    const res = await raw(EP.refreshToken, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-applicationname': 'connectportal',
        'x-requestfrom': 'mobile',
      },
      body: JSON.stringify({ RefreshToken: s.refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    const token = data?.Item?.tokenInfo?.accessToken ?? data?.access_token;
    if (!token) return false;
    const refresh = data?.Item?.tokenInfo?.refreshToken ?? data?.refresh_token ?? s.refresh;
    await sessionStore.patch({ token, refresh });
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
