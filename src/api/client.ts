import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL, GATEWAY } from './endpoints';

/**
 * Live session captured from the UPES web login (OAuth2 auth-code) inside the
 * in-app WebView. Every value here is read on-device at runtime — nothing is
 * baked into the app. The gateway requires all of these headers.
 */
export interface Session {
  token: string; // AccessToken (Bearer)
  refresh?: string | null; // RefreshToken
  studentId: string; // GUID -> x-studentUniqueId + StudentID params
  userId?: string | null; // numeric UserId -> notifications path
  appsecret: string; // x-appsecret (app-wide constant, grabbed in WebView)
  applicationName: string; // x-applicationname (e.g. "connectportal")
  requestFrom: string; // x-requestfrom (e.g. "web")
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

const DEFAULT_TIMEOUT = 20000;

function authHeaders(s: Session): Record<string, string> {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Authorization: `Bearer ${s.token}`,
    'x-applicationname': s.applicationName,
    'x-requestfrom': s.requestFrom,
    'x-appsecret': s.appsecret,
    'x-studentUniqueId': s.studentId,
  };
}

function withTimeout(ms: number) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return { signal: ctl.signal, done: () => clearTimeout(t) };
}

/** Call a gateway endpoint (prefixes BASE + apigateway/). */
export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; timeout?: number } = {},
): Promise<T> {
  const s = await sessionStore.get();
  if (!s) throw new ApiError(401, 'No session');
  const url = BASE_URL + GATEWAY + path;
  const t = withTimeout(opts.timeout ?? DEFAULT_TIMEOUT);
  try {
    const res = await fetch(url, {
      method: opts.method ?? 'GET',
      headers: authHeaders(s),
      body: opts.body != null ? JSON.stringify(opts.body) : undefined,
      signal: t.signal,
    });
    if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status} on ${path}`);
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  } finally {
    t.done();
  }
}

export async function hasSession(): Promise<boolean> {
  return !!(await sessionStore.get());
}

export async function logout() {
  await sessionStore.clear();
}

// Values the WebView captures from the logged-in portal.
export const LOGIN_URL = `${BASE_URL}oneportal/app/auth/login`;
export const DASHBOARD_HINT = 'connectportal/user/student';
