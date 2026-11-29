import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Last good copy of every read, kept on the phone so the app still shows
 * something when the UPES server is down. Loaded into memory once at launch
 * (`hydrate`) so screens can paint cached data on the first frame.
 */
type Entry = { at: number; data: unknown };
const P = 'myupesx.cache.';
const mem = new Map<string, Entry>();

export async function hydrate() {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(P));
    for (const [k, v] of await AsyncStorage.multiGet(keys)) if (v) mem.set(k.slice(P.length), JSON.parse(v));
  } catch {
    /* no cache is fine */
  }
}

export function peek<T>(key: string): { at: number; data: T } | null {
  return (mem.get(key) as { at: number; data: T } | undefined) ?? null;
}

export function put(key: string, data: unknown) {
  const e = { at: Date.now(), data };
  mem.set(key, e);
  AsyncStorage.setItem(P + key, JSON.stringify(e)).catch(() => {});
}

export async function clearAll() {
  mem.clear();
  try {
    await AsyncStorage.multiRemove((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(P)));
  } catch {
    /* ignore */
  }
}
