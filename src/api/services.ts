import { api, bootstrap, sessionStore } from './client';
import { peek, put } from './cache';
import * as lms from './lms';
import { clearFailure, notifyStale, reportFailure } from './diag';
import { EP } from './endpoints';
import type { AttendanceSummary, ClassSlot, LmsCourse, LmsDeadline, LmsGrade, Session, StudentInfo } from './types';

/**
 * Run a live call. Success is saved to the on-phone cache. On failure, the last
 * cached copy is returned (with a toast saying it is old); with no copy, the
 * failure is shown on screen and the empty fallback returned.
 */
async function liveOr<T>(what: string, key: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    const v = await fn();
    put(key, v);
    clearFailure(what);
    return v;
  } catch (e) {
    const old = peek<T>(key);
    if (old) {
      notifyStale(old.at);
      return old.data;
    }
    reportFailure(what, e);
    return fallback;
  }
}

/** Student GUID + numeric user id; re-runs the bootstrap if login didn't get them. */
async function ids() {
  const s = await sessionStore.get();
  let studentId = s?.studentId ?? '';
  if (!studentId) studentId = await bootstrap();
  if (!studentId) throw new Error('Could not load your student ID (studentloginbasicinfo failed)');
  const after = await sessionStore.get();
  return { studentId, userId: after?.userId ?? '' };
}

const num = (v: any): number => (typeof v === 'number' ? v : Number(v) || 0);
const pick = (o: any, keys: string[]): number => {
  for (const k of keys) if (o?.[k] != null && !Number.isNaN(Number(o[k]))) return Number(o[k]);
  return 0;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Portal SlotDate "2026-Nov-21" -> "2026-11-21". */
const slotDate = (v: any) => {
  const m = String(v ?? '').match(/(\d{4})-([A-Za-z]{3})-(\d{1,2})/);
  return m ? `${m[1]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[3].padStart(2, '0')}` : String(v ?? '').slice(0, 10);
};

/** Monday of the week `offset` weeks from now. */
export function monday(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
}
/** Cache key of a timetable week; screens use it to paint cached data first. */
export const ttKey = (offset: number) => `tt:${isoDate(monday(offset))}`;

/** Percent rounded DOWN, so 74.9 never shows as 75. */
export const pct = (present: number, total: number) => (total ? Math.floor((present * 100) / total) : 0);

let attCache: Promise<AttendanceSummary> | null = null;
/** Forget cached reads (sign-in / sign-out). */
export const clearCache = () => {
  attCache = null;
};

/** Classes you can miss (safe) or must attend in a row (short) to stay at 75%. */
export function budget(present: number, total: number) {
  const spare = Math.floor((present * 100 - 75 * total) / 75);
  return spare >= 0 ? { safe: true, n: spare } : { safe: false, n: Math.ceil((75 * total - present * 100) / 25) };
}

function to24h(s: any): string {
  const m = String(s ?? '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return String(s ?? '').slice(0, 5);
  let h = Number(m[1]);
  const ap = m[3]?.toUpperCase();
  if (ap === 'PM' && h !== 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

const EMPTY_STUDENT: StudentInfo = {
  studentId: '',
  name: '',
  enrollmentNo: '',
  program: '',
  photoUrl: null,
};

export const svc = {
  profile: () =>
    liveOr<StudentInfo>('Profile', 'profile', EMPTY_STUDENT, async () => {
      const r = await api<any>(EP.studentLoginBasicInfo);
      const it = r?.Items?.[0] ?? r?.Item ?? r;
      if (!it) return EMPTY_STUDENT;
      const name = [it.FirstName, it.MiddleName, it.LastName].filter(Boolean).join(' ').trim();
      return {
        studentId: String(it.StudentId ?? it.GlobalId ?? ''),
        name,
        enrollmentNo: it.ApplicationNo ?? it.GlobalId ?? '',
        program: it.CourseCodeName ?? it.CourseFamilyName ?? it.MajorName ?? '',
        school: it.DepartmentName ?? it.FacultyName,
        campus: it.CampusName ?? it.CenterName,
        term: it.TermName,
        email: it.EmailId,
        phone: it.MobileNumber ?? it.MobileNo,
        photoUrl: null,
      };
    }),

  /** Cached so Today, Attendance and a subject page share one read; pass true to refetch. */
  attendance: (force = false): Promise<AttendanceSummary> =>
    (attCache = !force && attCache ? attCache : liveOr<AttendanceSummary>('Attendance', 'attendance', { overallPercent: 0, courses: [] }, async () => {
      const { studentId } = await ids();
      // Per-subject register: term + course list from the dropdown, then every
      // course in one summary call (same flow as the attendance-ios-app).
      let fams: any[];
      try {
        fams = await api<any[]>(EP.attendanceDropdown, {
          method: 'POST',
          body: { StudentUniqueID: studentId, IsAttendance: true },
        });
      } catch (e) {
        if (peek('attendance')) throw e; // a cached per-subject copy beats an overall-only one
        // Keep the dashboard's overall % rather than showing nothing.
        reportFailure('Attendance by subject', e);
        const d = await api<any>(EP.studentAttendanceSummary, {
          method: 'POST',
          body: { SearchString: 'dashboardattendance', StudentUniqueID: studentId },
        });
        return { overallPercent: Math.floor(Number(d?.AttendanceSummary?.TotalPresentPercentage) || 0), courses: [] };
      }
      const fam = fams?.[0];
      const terms: any[] = fam?.TermDropdownDetailsList ?? [];
      const term = terms.find((x) => x.IsCurrentTerm) ?? terms[terms.length - 1];
      if (!term) throw new Error('No current term in attendance dropdown');
      const r = await api<any>(EP.studentAttendanceSummary, {
        method: 'POST',
        body: {
          StudentUniqueID: studentId,
          CourseFamilyId: fam.CourseFamilyId,
          TermCodeId: term.TermCodeId,
          CourseList: (term.ModuleDropdownDetailsList ?? []).map((m: any) => ({ ID: m.ModuleId, Name: m.ModuleName })),
          StartDate: String(term.TermStartDate).slice(0, 10),
          EndDate: isoDate(new Date()),
          TermStartDate: String(term.TermStartDate).slice(0, 10),
          TermEndDate: String(term.TermEndDate).slice(0, 10),
        },
      });
      const courses = (r?.AttendanceInfo ?? []).map((c: any) => {
        const dets: any[] = (c.AttendanceDetails ?? []).filter((d: any) => /^\d{4}-\d{2}-\d{2}/.test(String(d.SessionDate ?? '')));
        const present = dets.filter((d) => String(d.AttendanceStatus ?? '').toUpperCase().startsWith('PRESENT')).length;
        const total = dets.length;
        const sessions: Session[] = dets
          .map((d) => ({
            date: String(d.SessionDate).slice(0, 10),
            time: to24h(d.SessionTime),
            present: String(d.AttendanceStatus ?? '').toUpperCase().startsWith('PRESENT'),
          }))
          .sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
        return {
          courseCode: String(c.CohortCode || c.CourseId || c.CourseName),
          courseName: c.CourseName ?? '',
          present,
          total,
          percent: pct(present, total),
          sessions,
        };
      });
      const p = courses.reduce((s: number, c: any) => s + c.present, 0);
      const tot = courses.reduce((s: number, c: any) => s + c.total, 0);
      return { overallPercent: pct(p, tot), courses };
    })),

  lmsDeadlines: () =>
    liveOr<LmsDeadline[]>('Deadlines', 'lms:deadlines', [], () => lms.deadlines()),

  lmsCourses: () =>
    liveOr<LmsCourse[]>('Courses', 'lms:courses', [], () => lms.courses()),

  lmsGrades: () =>
    liveOr<Record<number, LmsGrade>>('Grades', 'lms:grades', {}, () => lms.grades()),

  timetable: (weekOffset = 0) =>
    liveOr<ClassSlot[]>('Timetable', ttKey(weekOffset), [], async () => {
      const { studentId } = await ids();
      const mon = monday(weekOffset);
      const sunday = new Date(mon);
      sunday.setDate(mon.getDate() + 6);
      const r = await api<any>(EP.timetable, {
        method: 'POST',
        body: {
          ActivityCode: 'studentdashboard',
          TimeTableContextDetails: {
            SlotStartDate: fmtDate(mon),
            SlotEndDate: fmtDate(sunday),
            StudentCode: studentId,
          },
        },
      });
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? []);
      // shortcut: the gateway answers 200 [] when it rejects the token, so an empty week never
      // replaces a saved non-empty one; a genuinely emptied week shows after the next good read.
      const saved = peek<ClassSlot[]>(ttKey(weekOffset))?.data;
      if (!arr.length && saved?.length) return saved;
      return arr.map((s, i) => {
        const mod = s.ModuleList?.[0] ?? {};
        const fp = s.FloorPlanDetails ?? {};
        const link = String(fp.MeetingLink ?? s.MeetingLink ?? '').trim();
        return {
          id: String(s.Id ?? s.TimeTableSlotId ?? i),
          date: slotDate(s.SlotDate),
          start: to24h(s.SlotStartTime),
          end: to24h(s.SlotEndTime),
          courseCode: mod.ModuleCode ?? '',
          courseName: mod.ModuleName ?? 'Class',
          faculty: s.TeacherList?.[0]?.Name,
          room: fp.VenueName ?? fp.VenueCode,
          link: /^https?:\/\//i.test(link) ? link : undefined,
        };
      });
    }),

};
