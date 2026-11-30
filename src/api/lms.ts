import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Linking } from 'react-native';
import { sessionStore } from './client';
import { allModules, buildFromState, buildSections } from './lmsStructure';
import { cleanName, htmlToText, localFileName, tokenFileUrl } from './text';
import type { LmsCourse, LmsDeadline, LmsFile, LmsSection } from './types';

/**
 * UPES LMS = Moodle. The official "UPES LMS" app is the Moodle Mobile app with a
 * custom login screen; it signs in with the student's EMAIL and a fixed password
 * ("Welcome@1234", recovered from the decompiled app), then uses standard Moodle
 * web services. We do the same natively — the whole LMS, no WebView, no redirect.
 */
const SITE = 'https://lms.upes.ac.in';
const MOODLE_PASSWORD = 'Welcome@1234';
const SERVICE = 'moodle_mobile_app';
const TOKEN_KEY = 'myupesx.lms.token';

class LmsError extends Error {}

let tokenCache: string | null = null;
let userIdCache: number | null = null;
let minting: Promise<string> | null = null; // one in-flight login shared by all callers

async function email(): Promise<string> {
  const e = (await sessionStore.get())?.email;
  if (!e) throw new LmsError('No UPES email on file — sign out and back in.');
  return e;
}

/** Moodle wstoken for this student, cached (tokens are long-lived). A cold open
 *  asks several endpoints at once; they all share ONE login instead of racing
 *  N logins at login/token.php (which some Moodle sites rate-limit). */
async function token(force = false): Promise<string> {
  if (!force) {
    if (tokenCache) return tokenCache;
    const saved = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
    if (saved) return (tokenCache = saved);
  }
  minting ??= (async () => {
    try {
      const u = encodeURIComponent(await email());
      const res = await fetch(`${SITE}/login/token.php?username=${u}&password=${encodeURIComponent(MOODLE_PASSWORD)}&service=${SERVICE}`);
      const j = await res.json().catch(() => ({}));
      if (!j?.token) throw new LmsError(j?.error || 'LMS login failed');
      tokenCache = j.token;
      AsyncStorage.setItem(TOKEN_KEY, j.token).catch(() => {});
      return j.token as string;
    } finally {
      minting = null;
    }
  })();
  return minting;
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
  // Moodle's own "in progress" classification = this term's courses; fall back to all.
  let list: any[] = [];
  try {
    const r = await call<{ courses: any[] }>('core_course_get_enrolled_courses_by_timeline_classification', {
      classification: 'inprogress',
      limit: 0,
      offset: 0,
      sort: 'fullname',
    });
    list = r?.courses ?? [];
  } catch {
    /* fall back below */
  }
  if (!list.length) {
    const uid = await userId();
    list = (await call<any[]>('core_enrol_get_users_courses', { userid: uid })) ?? [];
  }
  const now = Date.now();
  const live = list.filter((c) => c.visible !== 0 && !c.hidden && (!c.enddate || c.enddate * 1000 > now));
  // Current-term courses are tagged "…_SemN"; keep the highest sem only, which drops
  // untagged past courses (Leading Conversations). If nothing is tagged, keep all.
  const semOf = (c: any) => Number(String(c.fullname ?? c.shortname ?? '').match(/_Sem\s*(\d+)\s*$/i)?.[1] ?? 0);
  const maxSem = Math.max(0, ...live.map(semOf));
  const current = maxSem ? live.filter((c) => semOf(c) === maxSem) : live;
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
  const r = await call<{ events: any[] }>('core_calendar_get_action_events_by_timesort', { timesortfrom: now, limitnum: limit });
  // cmid is in the view URL (…view.php?id=<cmid>); needed to open the item natively.
  return (r?.events ?? []).map((e) => ({
    id: e.id,
    title: cleanName(e.name),
    course: cleanName(e.course?.fullname ?? e.course?.shortname ?? ''),
    courseId: e.course?.id ?? e.courseid ?? 0,
    cmid: Number(String(e.url ?? e.viewurl ?? '').match(/[?&]id=(\d+)/)?.[1] ?? 0),
    due: (e.timesort ?? e.timestart) * 1000,
    kind: e.modulename ?? 'event',
    url: e.url ?? e.viewurl ?? null,
  }));
}

/** Grade items within one course (only ones that actually have a grade). */
export async function courseGrades(courseId: number): Promise<{ item: string; grade: string }[]> {
  const uid = await userId();
  const r = await call<{ usergrades: { gradeitems: any[] }[] }>('gradereport_user_get_grade_items', { courseid: courseId, userid: uid });
  const items = r?.usergrades?.[0]?.gradeitems ?? [];
  return items
    .filter((g) => g.itemname && g.graderaw != null && g.gradeformatted && !/^-$/.test(String(g.gradeformatted).trim()))
    .map((g) => ({ item: cleanName(g.itemname), grade: String(g.gradeformatted) }));
}

/** Raw core_course_get_contents, cached per course (one call feeds the list and every detail). */
const rawCache = new Map<number, Promise<any[]>>();
function rawContents(courseId: number): Promise<any[]> {
  let p = rawCache.get(courseId);
  if (!p) {
    p = call<any[]>('core_course_get_contents', { courseid: courseId }).then((r) => r ?? []).catch((e) => {
      rawCache.delete(courseId); // don't cache a failure
      throw e;
    });
    rawCache.set(courseId, p);
  }
  return p;
}

/** Course format state (reliable section tree), cached per course. */
const stateCache = new Map<number, Promise<any>>();
function courseState(courseId: number): Promise<any> {
  let p = stateCache.get(courseId);
  if (!p) {
    p = call<any>('core_courseformat_get_state', { courseid: courseId }).catch(() => null);
    stateCache.set(courseId, p);
  }
  return p;
}

/** Sections (with nested subsections) of a course. */
export async function courseContents(courseId: number): Promise<LmsSection[]> {
  const contents = await rawContents(courseId);
  const state = await courseState(courseId);
  // The state gives the true parent/child tree; fall back to the contents heuristic.
  return buildFromState(state, contents) ?? buildSections(contents);
}

export type ModuleDetail = {
  name: string;
  kind: string;
  intro: string;
  due: number | null;
  status: string | null;
  grade: string | null;
  files: LmsFile[]; // instruction docs / the resource's files
  submitted: LmsFile[]; // files you submitted
  externalUrl: string | null; // a 'url' activity / link in a label
};

/** Full detail of one activity, rendered natively (no web login wall). */
export async function moduleDetail(courseId: number, cmid: number): Promise<ModuleDetail> {
  const m = allModules(await courseContents(courseId)).find((x) => x.id === cmid) ?? null;
  let intro = m?.intro ?? '';
  let due: number | null = null;
  let status: string | null = null;
  let grade: string | null = null;
  let files = m?.files ?? [];
  let submitted: LmsFile[] = [];
  const externalUrl = m?.link ?? null;

  if (m?.kind === 'page') {
    const r = await call<{ pages: any[] }>('mod_page_get_pages_by_courses', { courseids: [courseId] }).catch(() => null);
    const pg = r?.pages?.find((p) => p.coursemodule === cmid);
    if (pg?.content) intro = htmlToText(pg.content) || intro;
    files = [...files, ...pluginFiles(pg?.contentfiles)];
  } else if (m?.kind === 'assign') {
    const r = await call<{ courses: { assignments: any[] }[] }>('mod_assign_get_assignments', { courseids: [courseId] }).catch(() => null);
    const a = r?.courses?.flatMap((c) => c.assignments).find((x) => x.cmid === cmid);
    if (a) {
      if (a.duedate) due = a.duedate * 1000;
      if (a.intro) intro = htmlToText(a.intro) || intro;
      files = [...files, ...pluginFiles(a.introattachments)];
      const ss = await call<any>('mod_assign_get_submission_status', { assignid: a.id }).catch(() => null);
      const sub = ss?.lastattempt?.submission;
      if (sub) status = sub.status === 'submitted' ? 'Submitted' : 'Draft (not submitted)';
      else if (ss) status = 'Not submitted';
      submitted = (sub?.plugins ?? []).flatMap((p: any) => (p.fileareas ?? []).flatMap((fa: any) => pluginFiles(fa.files)));
      const g = ss?.feedback?.grade?.grade;
      if (g != null && g !== '' && g !== '-') grade = String(g);
    }
  }
  return { name: m?.name ?? 'Activity', kind: m?.kind ?? '', intro, due, status, grade, files, submitted, externalUrl };
}

function pluginFiles(list: any): LmsFile[] {
  return (Array.isArray(list) ? list : []).filter((f) => f.filename && f.filename !== '.').map((f) => ({ name: f.filename, url: f.fileurl }));
}

// --- files ---

/** Download an LMS file and open it in iOS Quick Look / Android viewer. */
export async function openFile(url: string, name: string): Promise<void> {
  const wstoken = await token();
  const dir = new Directory(Paths.cache, 'lms-files');
  try {
    dir.create({ intermediates: true, idempotent: true });
  } catch {
    /* already exists */
  }
  const dest = new File(dir, localFileName(url, name));
  try {
    // Re-download if missing or older than a day, so a file the teacher replaced isn't stale.
    const fresh = dest.exists && Date.now() - (dest.modificationTime ?? 0) < 86_400_000;
    if (!fresh) {
      if (dest.exists) {
        try {
          dest.delete(); // drop the stale copy before pulling the new one
        } catch {
          /* ignore */
        }
      }
      await File.downloadFileAsync(tokenFileUrl(url, wstoken), dest, { idempotent: true });
    }
    await File.preview(dest, { title: name });
  } catch (e) {
    // Last resort: hand the authenticated URL to the system so the file still opens.
    await Linking.openURL(tokenFileUrl(url, wstoken)).catch(() => {
      throw e instanceof Error ? e : new LmsError('Could not open this file');
    });
  }
}

/** Forget fetched course data so the next read is fresh (app reopened / pull to refresh). */
export function clearLmsCaches() {
  rawCache.clear();
  stateCache.clear();
}

/** Drop the cached + stored token and course contents (sign-out). */
export async function clearLms() {
  tokenCache = null;
  userIdCache = null;
  minting = null;
  clearLmsCaches();
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
}
