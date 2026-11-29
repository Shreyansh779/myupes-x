import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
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
  email?: string | null; // EmailId, for the LMS (Moodle) login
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

/** Expiry (seconds since epoch) of a JWT access token, or null if unreadable. */
export function jwtExp(token: string): number | null {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(p + '='.repeat((4 - (p.length % 4)) % 4))).exp ?? null;
  } catch {
    return null;
  }
}

/** Call a gateway endpoint (BASE + apigateway/ + path), with one refresh retry on 401. */
export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; timeout?: number; retry?: boolean } = {},
): Promise<T> {
  // The gateway never says 401 for a dead token (it answers 500, 400 "request is not
  // valid", or 200 with an empty list), so log in again *before* the token expires.
  if (opts.retry !== false) {
    const exp = jwtExp((await sessionStore.get())?.token ?? '');
    if (exp && exp * 1000 < Date.now() + 60_000) await tryRefresh();
  }
  const sentWith = (await sessionStore.get())?.token;
  const t = withTimeout(opts.timeout ?? TIMEOUT);
  try {
    const res = await fetch(BASE_URL + GATEWAY + path, {
      method: opts.method ?? 'GET',
      headers: await dataHeaders(),
      body: opts.body != null ? JSON.stringify(opts.body) : undefined,
      signal: t.signal,
    });
    const text = await res.text();
    const authFailed = res.status === 401 || res.status === 500 || (res.status === 400 && /not valid/i.test(text));
    if (authFailed && opts.retry !== false) {
      // Another request already logged in again (a new login cancels the old token):
      // just retry with the new token instead of logging in yet again.
      const now = (await sessionStore.get())?.token;
      if (now && now !== sentWith) return api<T>(path, { ...opts, retry: false });
      if (await tryRefresh()) return api<T>(path, { ...opts, retry: false });
      if (res.status === 401) {
        // Token is dead and can't be refreshed -> back to the login screen.
        await sessionStore.clear();
        emitSessionExpired();
      }
    }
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
  // JSON content type: the server answers form-urlencoded with HTTP 415.
  const res = await raw(EP.token, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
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
    throw new ApiError(res.status, data?.Message ?? data?.message ?? `Sign-in failed (HTTP ${res.status})`);
  }
  // A silent re-login is the same student: keep the IDs so requests in flight still match.
  const prev = await sessionStore.get();
  const same = prev?.token && prev.userId != null && uid != null && prev.userId === String(uid);
  await sessionStore.set({
    token,
    refresh: refresh ?? null,
    studentId: same ? prev.studentId : '',
    userId: uid != null ? String(uid) : (prev?.userId ?? null),
  });
  await SecureStore.setItemAsync(CREDS, JSON.stringify({ userId, password }));
  if (!(await sessionStore.get())?.studentId) await bootstrap();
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
        userId: s?.userId ?? (it.UserId != null ? String(it.UserId) : null), // login's UserId is the one notifications want
        email: it.EmailId ?? s?.email ?? null,
      });
      return studentId;
    }
  } catch {
    /* retried lazily by services when the GUID is missing */
  }
  return '';
}

// The server's refresh endpoint needs a ClientSecret only the website has, so
// "refresh" = silently log in again with the credentials saved in the Keychain.
const CREDS = 'myupesx.creds';
let relogin: Promise<boolean> | null = null;

function tryRefresh(): Promise<boolean> {
  // One re-login shared by all requests that hit 401 at the same time.
  relogin ??= (async () => {
    try {
      const saved = await SecureStore.getItemAsync(CREDS);
      if (!saved) return false;
      const { userId, password } = JSON.parse(saved);
      await login(userId, password);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) await SecureStore.deleteItemAsync(CREDS); // password changed
      return false;
    } finally {
      relogin = null;
    }
  })();
  return relogin;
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
  await SecureStore.deleteItemAsync(CREDS);
}
