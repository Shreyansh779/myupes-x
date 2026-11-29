import AsyncStorage from '@react-native-async-storage/async-storage';
import { sessionStore } from './client';
import type { LmsCourse, LmsDeadline, LmsGrade, LmsSection } from './types';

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

/** Enrolled courses. */
export async function courses(): Promise<LmsCourse[]> {
  const uid = await userId();
  const list = await call<any[]>('core_enrol_get_users_courses', { userid: uid });
  return (list ?? []).map((c) => ({
    id: c.id,
    name: c.fullname || c.shortname || `Course ${c.id}`,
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
    title: e.name,
    course: e.course?.fullname ?? e.course?.shortname ?? '',
    due: (e.timesort ?? e.timestart) * 1000,
    kind: e.modulename ?? 'event',
    url: e.url ?? e.viewurl ?? null,
  }));
}

/** Overall grade per course, keyed by course id. */
export async function grades(): Promise<Record<number, LmsGrade>> {
  const r = await call<{ grades: any[] }>('gradereport_overview_get_course_grades');
  const out: Record<number, LmsGrade> = {};
  for (const g of r?.grades ?? []) out[g.courseid] = { courseId: g.courseid, grade: g.grade ?? null, rawgrade: g.rawgrade ?? null };
  return out;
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
    name: s.name || 'Section',
    modules: (s.modules ?? []).map((m: any) => ({
      id: m.id,
      name: m.name,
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

/** Drop the cached + stored token (sign-out). */
export async function clearLms() {
  tokenCache = null;
  userIdCache = null;
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
}
