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
  // Moodle's own "in progress" classification = this term's courses, so past-term
  // ones (e.g. Leading Conversations) drop out. Fall back to all enrolments.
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
    const all = (await call<any[]>('core_enrol_get_users_courses', { userid: uid })) ?? [];
    const now = Date.now();
    list = all.filter((c) => c.visible !== 0 && !c.hidden && (!c.enddate || c.enddate * 1000 > now));
  }
  const live = list.filter((c) => c.visible !== 0 && !c.hidden);
  // If names carry a "_SemN" tag, keep only the highest sem (drops stray older-term courses).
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

const mapModule = (m: any) => ({
  id: m.id,
  name: cleanName(m.name),
  kind: m.modname,
  url: m.url ?? null,
  intro: htmlToText(m.description ?? ''),
  files: (m.contents ?? []).filter((c: any) => c.type === 'file').map((c: any) => ({ name: c.filename, url: c.fileurl })),
});

/** Raw core_course_get_contents, cached per course (one call feeds the list and every detail). */
const rawCache = new Map<number, Promise<any[]>>();
function rawContents(courseId: number): Promise<any[]> {
  let p = rawCache.get(courseId);
  if (!p) {
    p = call<any[]>('core_course_get_contents', { courseid: courseId }).then((r) => r ?? []);
    rawCache.set(courseId, p);
  }
  return p;
}

/** Sections + activities of one course. Delegated subsections are shown as their
 *  own sections (Unit-4 etc.); the 'subsection' pointer rows are dropped so the
 *  real content appears directly instead of a dead "nothing to show" row. */
export async function courseContents(courseId: number): Promise<LmsSection[]> {
  const sections = await rawContents(courseId);
  return sections
    .map((s) => ({
      id: s.id,
      name: cleanName(s.name || 'Section'),
      modules: (s.modules ?? []).filter((m: any) => m.modname !== 'label' && m.modname !== 'subsection').map(mapModule),
    }))
    .filter((s) => s.modules.length);
}

/**
 * Keep only the sections that are YOUR teachers' (every word of a teacher's name
 * appears in the section title), plus sections that belong to no teacher at all
 * (General, batch packs, shared material). Mirrors the attendance-ios-app filter.
 * With no known teachers for the course, nothing is hidden.
 */
const HON = new Set(['dr', 'prof', 'mr', 'mrs', 'ms']);
const nameWords = (s: string) => (s || '').toLowerCase().replace(/[^a-z]+/g, ' ').split(' ').filter((w) => w.length >= 2 && !HON.has(w));
function isTeacherSection(title: string, teachers: string[]): boolean {
  const have = nameWords(title);
  return teachers.some((t) => {
    const want = nameWords(t);
    return want.length > 0 && want.every((w) => have.includes(w));
  });
}
function personish(title: string): boolean {
  const s = (title || '').replace(/[_|.]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(dr|prof|mr|mrs|ms)[\s.]/i.test(s)) return true;
  const w = s.split(' ');
  return w.length >= 2 && /^[A-Za-z]{3,}$/.test(w[0]) && /^[A-Za-z]{2,}$/.test(w[1]);
}
export function visibleSections(sections: LmsSection[], teachers: string[]): LmsSection[] {
  if (!teachers.length) return sections;
  return sections.filter((sec) => {
    const core = sec.name.replace(/\([^)]*\)/g, ' ');
    return isTeacherSection(core, teachers) || !personish(core);
  });
}

export type LmsFile = { name: string; url: string };
export type ModuleChild = { id: number; name: string; kind: string; files: LmsFile[] };
export type ModuleDetail = {
  name: string;
  kind: string;
  intro: string;
  due: number | null;
  status: string | null; // assignment submission status
  grade: string | null;
  files: LmsFile[]; // instruction docs
  submitted: LmsFile[]; // files you submitted
  children: ModuleChild[]; // sub-activities (subsection / folder)
  externalUrl: string | null;
};

/** Full detail of one activity, rendered natively (no web login wall). */
export async function moduleDetail(courseId: number, cmid: number): Promise<ModuleDetail> {
  const sections = await rawContents(courseId);
  const raw = sections.flatMap((s) => s.modules ?? []).find((x: any) => x.id === cmid);
  const m = raw ? mapModule(raw) : null;
  let intro = m?.intro ?? '';
  let due: number | null = null;
  let status: string | null = null;
  let files = m?.files ?? [];
  let submitted: LmsFile[] = [];
  let grade: string | null = null;
  let children: ModuleChild[] = [];
  const externalUrl = m?.kind === 'url' ? m.files[0]?.url ?? m.url : null;

  if (m?.kind === 'subsection') {
    // Content is a separate "delegated" section. It links back by itemid = the module's
    // instance (not its cmid); fall back to matching by name if the ids don't line up.
    const delegated = sections.filter((s) => s.component); // only delegated sections carry a component
    const sub =
      delegated.find((s) => raw?.instance != null && Number(s.itemid) === Number(raw.instance)) ??
      delegated.find((s) => cleanName(s.name || '') === cleanName(raw?.name || '')) ??
      null;
    children = (sub?.modules ?? [])
      .filter((x: any) => x.modname !== 'label')
      .map((x: any) => {
        const mm = mapModule(x);
        return { id: mm.id, name: mm.name, kind: mm.kind, files: mm.files };
      });
  } else if (m?.kind === 'folder') {
    // Folder content is its files (already in `files`); nothing else to fetch.
  } else if (m?.kind === 'page') {
    try {
      const r = await call<{ pages: any[] }>('mod_page_get_pages_by_courses', { courseids: [courseId] });
      const pg = r?.pages?.find((p) => p.coursemodule === cmid);
      if (pg?.content) intro = htmlToText(pg.content) || intro;
      files = [...files, ...pluginFiles(pg?.contentfiles)];
    } catch {
      /* best-effort */
    }
  } else if (m?.kind === 'assign') {
    try {
      const r = await call<{ courses: { assignments: any[] }[] }>('mod_assign_get_assignments', { courseids: [courseId] });
      const a = r?.courses?.flatMap((c) => c.assignments).find((x) => x.cmid === cmid);
      if (a) {
        if (a.duedate) due = a.duedate * 1000;
        if (a.intro) intro = htmlToText(a.intro) || intro;
        // Instructions' own attachments (the docs the teacher provided).
        files = [...files, ...pluginFiles(a.introattachments)];
      }
      if (a?.id) {
        const ss = await call<any>('mod_assign_get_submission_status', { assignid: a.id }).catch(() => null);
        const sub = ss?.lastattempt?.submission;
        if (sub) status = sub.status === 'submitted' ? 'Submitted' : 'Draft (not submitted)';
        else if (ss) status = 'Not submitted';
        // Files the student has already submitted.
        submitted = (sub?.plugins ?? []).flatMap((p: any) => (p.fileareas ?? []).flatMap((fa: any) => pluginFiles(fa.files)));
        // Grade, if marked.
        const g = ss?.feedback?.grade?.grade;
        if (g != null && g !== '' && g !== '-') grade = String(g);
      }
    } catch {
      /* best-effort */
    }
  }
  return { name: m?.name ?? 'Activity', kind: m?.kind ?? '', intro, due, status, grade, files, submitted, children, externalUrl };
}

/** Append the wstoken so a Moodle pluginfile URL opens without a browser login. */
export async function withToken(url: string): Promise<string> {
  const wstoken = await token();
  return `${url}${url.includes('?') ? '&' : '?'}token=${wstoken}`;
}

/** Open a file (PDF, doc…) in an in-app viewer. Works via the token, no login needed. */
export async function openFile(url: string) {
  await WebBrowser.openBrowserAsync(await withToken(url), { presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
}

/** Map a Moodle file list to {name, url}, ignoring the '.' folder placeholders. */
function pluginFiles(list: any): { name: string; url: string }[] {
  return (Array.isArray(list) ? list : []).filter((f) => f.filename && f.filename !== '.').map((f) => ({ name: f.filename, url: f.fileurl }));
}

/** Moodle intro/description HTML -> readable plain text. */
function htmlToText(html: string): string {
  return cleanName(
    (html || '')
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' '),
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Drop the cached + stored token (sign-out). */
export async function clearLms() {
  tokenCache = null;
  userIdCache = null;
  rawCache.clear();
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
}
