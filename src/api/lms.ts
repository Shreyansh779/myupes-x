import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { sessionStore } from './client';
import type { LmsCourse, LmsDeadline, LmsSection } from './types';

/** Moodle names arrive HTML-escaped and tagged with a term suffix ("… &amp; … _Sem5"). */
export function cleanName(s: string): string {
  return (s || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s*[_-]\s*Sem\s*\d+\s*$/i, '')
    .trim();
}

/**
 * UPES LMS = Moodle. The official "UPES LMS" app is the Moodle Mobile app with a
 * custom login screen; it signs in with the student's EMAIL and a fixed password
 * ("Welcome@1234", recovered from the decompiled app), then uses standard Moodle
 * web services. We do the same natively — no WebView, no redirect from Connect.
 */
const SITE = 'https://lms.upes.ac.in';
const MOODLE_PASSWORD = 'Welcome@1234';
const SERVICE = 'moodle_mobile_app';
const TOKEN_KEY = 'myupesx.lms.token';

class LmsError extends Error {}

let tokenCache: string | null = null;
let userIdCache: number | null = null;

async function email(): Promise<string> {
  const e = (await sessionStore.get())?.email;
  if (!e) throw new LmsError('No UPES email on file — sign out and back in.');
  return e;
}

/** Moodle wstoken for this student, cached (tokens are long-lived). */
async function token(force = false): Promise<string> {
  if (!force) {
    if (tokenCache) return tokenCache;
    const saved = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
    if (saved) return (tokenCache = saved);
  }
  const u = encodeURIComponent(await email());
  const res = await fetch(`${SITE}/login/token.php?username=${u}&password=${encodeURIComponent(MOODLE_PASSWORD)}&service=${SERVICE}`);
  const j = await res.json().catch(() => ({}));
  if (!j?.token) throw new LmsError(j?.error || 'LMS login failed');
  tokenCache = j.token;
  AsyncStorage.setItem(TOKEN_KEY, j.token).catch(() => {});
  return j.token;
}

/** Flatten Moodle's PHP-style params: { courseids: [5,6] } -> courseids[0]=5&courseids[1]=6. */
function encode(obj: Record<string, unknown>, prefix = ''): string[] {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => out.push(...encode({ [i]: item }, key)));
    else if (v && typeof v === 'object') out.push(...encode(v as Record<string, unknown>, key));
    else if (v != null) out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out;
}

/** Call a Moodle web service function. One token refresh retry on an invalid token. */
async function call<T>(wsfunction: string, params: Record<string, unknown> = {}, retry = true): Promise<T> {
  const wstoken = await token();
  const body = [`wstoken=${wstoken}`, `wsfunction=${wsfunction}`, 'moodlewsrestformat=json', ...encode(params)].join('&');
  const res = await fetch(`${SITE}/webservice/rest/server.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const j = await res.json().catch(() => null);
  if (j && j.errorcode) {
    if (retry && (j.errorcode === 'invalidtoken' || j.errorcode === 'accessexception')) {
      await token(true);
      return call<T>(wsfunction, params, false);
    }
    throw new LmsError(j.message || j.errorcode);
  }
  return j as T;
}

async function userId(): Promise<number> {
  if (userIdCache) return userIdCache;
  const info = await call<{ userid: number }>('core_webservice_get_site_info');
  return (userIdCache = info.userid);
}

/** Current-term enrolled courses. */
export async function courses(): Promise<LmsCourse[]> {
  const uid = await userId();
  const list = await call<any[]>('core_enrol_get_users_courses', { userid: uid });
  const now = Date.now();
  // Current = visible, not hidden, not ended.
  const live = (list ?? []).filter((c) => c.visible !== 0 && !c.hidden && (!c.enddate || c.enddate * 1000 > now));
  // Course names carry a "_SemN" tag; keep only the highest sem (plus untagged current courses).
  const semOf = (c: any) => Number(String(c.fullname ?? c.shortname ?? '').match(/Sem\s*(\d+)/i)?.[1] ?? 0);
  const maxSem = Math.max(0, ...live.map(semOf));
  const current = maxSem ? live.filter((c) => { const n = semOf(c); return n === maxSem || n === 0; }) : live;
  return current.map((c) => ({
    id: c.id,
    name: cleanName(c.fullname || c.shortname || `Course ${c.id}`),
    short: c.shortname,
    progress: typeof c.progress === 'number' ? c.progress : null,
  }));
}

/** Upcoming assignments / quizzes, soonest first. */
export async function deadlines(limit = 30): Promise<LmsDeadline[]> {
  const now = Math.floor(Date.now() / 1000);
  const r = await call<{ events: any[] }>('core_calendar_get_action_events_by_timesort', {
    timesortfrom: now,
    limitnum: limit,
  });
  return (r?.events ?? []).map((e) => ({
    id: e.id,
    title: cleanName(e.name),
    course: cleanName(e.course?.fullname ?? e.course?.shortname ?? ''),
    due: (e.timesort ?? e.timestart) * 1000,
    kind: e.modulename ?? 'event',
    url: e.url ?? e.viewurl ?? null,
  }));
}

/** Grade items within one course. */
export async function courseGrades(courseId: number): Promise<{ item: string; grade: string }[]> {
  const uid = await userId();
  const r = await call<{ usergrades: { gradeitems: any[] }[] }>('gradereport_user_get_grade_items', { courseid: courseId, userid: uid });
  const items = r?.usergrades?.[0]?.gradeitems ?? [];
  return items
    .filter((g) => g.itemname)
    .map((g) => ({ item: g.itemname, grade: g.gradeformatted || '—' }));
}

/** Sections + activities of one course. */
export async function courseContents(courseId: number): Promise<LmsSection[]> {
  const sections = await call<any[]>('core_course_get_contents', { courseid: courseId });
  return (sections ?? []).map((s) => ({
    id: s.id,
    name: cleanName(s.name || 'Section'),
    modules: (s.modules ?? []).map((m: any) => ({
      id: m.id,
      name: cleanName(m.name),
      kind: m.modname,
      url: m.url ?? null,
      // File activities carry their download links; the token lets us open them.
      files: (m.contents ?? []).filter((c: any) => c.type === 'file').map((c: any) => ({ name: c.filename, url: c.fileurl })),
    })),
  }));
}

/** Append the wstoken so a Moodle pluginfile URL opens without a browser login. */
export async function withToken(url: string): Promise<string> {
  const wstoken = await token();
  return `${url}${url.includes('?') ? '&' : '?'}token=${wstoken}`;
}

/** Wrap any Moodle URL so it opens already logged in (same trick the LMS app uses). */
async function autologinUrl(target: string): Promise<string> {
  try {
    const uid = await userId();
    const d = await call<{ key: string; autologinurl: string }>('tool_mobile_get_autologin_key');
    if (d?.autologinurl && d?.key) {
      return `${d.autologinurl}?userid=${uid}&key=${d.key}&urltogo=${encodeURIComponent(target)}`;
    }
  } catch {
    /* key has a cooldown and can be disabled; fall back to the raw URL */
  }
  return target;
}

/** Open LMS content inside the app (an in-app Safari sheet, not a separate browser). */
export async function openInApp(url: string, isFile = false) {
  const final = isFile ? await withToken(url) : await autologinUrl(url);
  await WebBrowser.openBrowserAsync(final, { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
}

/** Drop the cached + stored token (sign-out). */
export async function clearLms() {
  tokenCache = null;
  userIdCache = null;
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
}
