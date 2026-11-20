import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { BASE_URL, EP } from './endpoints';

// --- Token storage ---
const K = {
  access: 'userToken',
  refresh: 'refreshToken',
  role: 'activeRole',
  roleName: 'activeRoleName',
  remember: 'rememberMeData',
  clientId: 'ssoClientId',
  clientSecret: 'ssoClientSecret',
};

export const tokenStore = {
  async get() {
    const [access, refresh, role, roleName] = await Promise.all([
      AsyncStorage.getItem(K.access),
      AsyncStorage.getItem(K.refresh),
      AsyncStorage.getItem(K.role),
      AsyncStorage.getItem(K.roleName),
    ]);
    return { access, refresh, role, roleName };
  },
  async set(access: string, refresh: string) {
    await AsyncStorage.multiSet([
      [K.access, access],
      [K.refresh, refresh],
    ]);
  },
  async setRole(id: string, name: string) {
    await AsyncStorage.multiSet([
      [K.role, id],
      [K.roleName, name],
    ]);
  },
  async clear() {
    await AsyncStorage.multiRemove([K.access, K.refresh, K.role, K.roleName]);
  },
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const platformHeader =
  Platform.OS === 'ios' ? 'WEB_IOS' : Platform.OS === 'android' ? 'WEB_ANDROID' : 'WEB';

const DEFAULT_TIMEOUT = 20000;

async function authHeaders(): Promise<Record<string, string>> {
  const { access, role, roleName } = await tokenStore.get();
  const h: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    platform: platformHeader,
  };
  if (access) h.Authorization = `Bearer ${access}`;
  if (role) h['X-User-In-Role'] = role;
  if (roleName) h['X-User-In-Role-Name'] = roleName;
  return h;
}

function withTimeout(ms: number) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  return { signal: ctl.signal, done: () => clearTimeout(t) };
}

async function raw(
  path: string,
  init: RequestInit & { timeout?: number } = {},
): Promise<Response> {
  const { timeout = DEFAULT_TIMEOUT, ...rest } = init;
  const url = path.startsWith('http') ? path : BASE_URL + path;
  const t = withTimeout(timeout);
  try {
    return await fetch(url, { ...rest, signal: t.signal });
  } finally {
    t.done();
  }
}

/** GET/POST JSON with auth + one silent refresh retry on 401. */
export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; timeout?: number; retry?: boolean } = {},
): Promise<T> {
  const headers = await authHeaders();
  const res = await raw(path, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body != null ? JSON.stringify(opts.body) : undefined,
    timeout: opts.timeout,
  });

  if (res.status === 401 && opts.retry !== false) {
    const ok = await tryRefresh();
    if (ok) return api<T>(path, { ...opts, retry: false });
  }
  if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status} on ${path}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

// --- Auth flow (OAuth2 SSO, recovered from the original app) ---

export async function setSsoConfig(clientId: string, clientSecret: string) {
  await AsyncStorage.multiSet([
    [K.clientId, clientId.trim()],
    [K.clientSecret, clientSecret.trim()],
  ]);
}

export async function getSsoConfig() {
  // ClientId/Secret are provisioned at runtime by the original app's bootstrap.
  // Allow override via stored values; otherwise the token call still runs and
  // the UI degrades to demo mode if the handshake is rejected.
  const [id, secret] = await Promise.all([
    AsyncStorage.getItem(K.clientId),
    AsyncStorage.getItem(K.clientSecret),
  ]);
  return { clientId: id ?? '', clientSecret: secret ?? '' };
}

export async function login(userId: string, password: string): Promise<boolean> {
  const { clientId, clientSecret } = await getSsoConfig();
  const qs = new URLSearchParams({
    client_id: clientId,
    clientSecret,
  }).toString();
  const res = await raw(`${EP.token}?${qs}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      platform: platformHeader,
    },
    body: JSON.stringify({ UserId: userId, Password: password, Captcha: '-' }),
  });
  if (!res.ok) throw new ApiError(res.status, 'Invalid credentials');
  const data = (await res.json()) as { access_token: string; refresh_token: string };
  if (!data?.access_token) throw new ApiError(500, 'No token returned');
  await tokenStore.set(data.access_token, data.refresh_token);
  return true;
}

/** Probe the token endpoint with the given SSO keys + throwaway creds.
 *  A 400/401 means the client keys were accepted (only the user creds failed);
 *  500 usually means the client_id/clientSecret pair itself is wrong. */
export async function testSsoConfig(clientId: string, clientSecret: string) {
  const qs = new URLSearchParams({ client_id: clientId.trim(), clientSecret: clientSecret.trim() }).toString();
  try {
    const res = await raw(`${EP.token}?${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', platform: platformHeader },
      body: JSON.stringify({ UserId: '__probe__', Password: '__probe__', Captcha: '-' }),
      timeout: 10000,
    });
    const keysOk = res.status === 400 || res.status === 401 || res.status === 200;
    return { status: res.status, keysOk };
  } catch (e: any) {
    return { status: 0, keysOk: false, error: e?.message ?? 'network error' };
  }
}

async function tryRefresh(): Promise<boolean> {
  const { refresh } = await tokenStore.get();
  if (!refresh) return false;
  try {
    const res = await raw(EP.refreshToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { access_token: string; refresh_token: string };
    if (!data?.access_token) return false;
    await tokenStore.set(data.access_token, data.refresh_token ?? refresh);
    return true;
  } catch {
    return false;
  }
}

export async function logout() {
  const { refresh } = await tokenStore.get();
  try {
    if (refresh)
      await raw(EP.logout, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({ refresh_token: refresh }),
        timeout: 5000,
      });
  } catch {
    /* best-effort */
  }
  await tokenStore.clear();
}

export async function forgotPassword(userId: string): Promise<void> {
  await raw(EP.forgotPassword, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ UserId: userId }),
  }).catch(() => {});
}
