import { api, bootstrap, sessionStore } from './client';
import { clearFailure, reportFailure } from './diag';
import { EP } from './endpoints';
import type {
  AppNotification,
  AttendanceSummary,
  CampusEvent,
  ClassSlot,
  StudentInfo,
} from './types';

/** Run a live call; on failure record why (shown on Home) and return the empty fallback. */
async function liveOr<T>(what: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    const v = await fn();
    clearFailure(what);
    return v;
  } catch (e) {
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
    liveOr<StudentInfo>('Profile', EMPTY_STUDENT, async () => {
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

  attendance: () =>
    liveOr<AttendanceSummary>('Attendance', { overallPercent: 0, courses: [] }, async () => {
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
        // Keep the dashboard's overall % rather than showing nothing.
        reportFailure('Attendance by subject', e);
        const d = await api<any>(EP.studentAttendanceSummary, {
          method: 'POST',
          body: { SearchString: 'dashboardattendance', StudentUniqueID: studentId },
        });
        return { overallPercent: Math.round(Number(d?.AttendanceSummary?.TotalPresentPercentage) || 0), courses: [] };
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
        return {
          courseCode: String(c.CohortCode || c.CourseId || c.CourseName),
          courseName: c.CourseName ?? '',
          present,
          total,
          percent: total ? Math.round((present / total) * 100) : 0,
        };
      });
      const p = courses.reduce((s: number, c: any) => s + c.present, 0);
      const tot = courses.reduce((s: number, c: any) => s + c.total, 0);
      return { overallPercent: tot ? Math.round((p / tot) * 100) : 0, courses };
    }),

  timetable: (weekOffset = 0) =>
    liveOr<ClassSlot[]>('Timetable', [], async () => {
      const { studentId } = await ids();
      const monday = new Date();
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset * 7);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const r = await api<any>(EP.timetable, {
        method: 'POST',
        body: {
          ActivityCode: 'studentdashboard',
          TimeTableContextDetails: {
            SlotStartDate: fmtDate(monday),
            SlotEndDate: fmtDate(sunday),
            StudentCode: studentId,
          },
        },
      });
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? []);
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

  events: () =>
    liveOr<CampusEvent[]>('Events', [], async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.holidayEventList, { method: 'POST', body: { StudentUniqueId: studentId } });
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? []);
      return arr.map((e, i) => ({
        id: String(e.Id ?? e.EventId ?? i),
        title: e.Name ?? e.Title ?? 'Event',
        date: e.StartDate ?? e.Date ?? new Date().toISOString(),
        type: e.Type ?? e.SubType ?? 'Event',
        description: e.SubType ?? e.Description,
      }));
    }),

  notifications: () =>
    liveOr<AppNotification[]>('Notifications', [], async () => {
      const { userId } = await ids();
      const r = await api<any>(`${EP.notifications}${encodeURIComponent(userId)}/0/0`); // path the original app uses
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? r?.data ?? []);
      return arr.map((n, i) => ({
        id: String(n.Id ?? n.NotificationId ?? i),
        title: n.Title ?? n.Message ?? n.Subject ?? 'Notification',
        body: n.Description ?? n.Body,
        date: n.CreatedDate ?? n.Date ?? new Date().toISOString(),
        read: !!(n.IsRead ?? n.Read),
        icon: 'notifications',
      }));
    }),
};
