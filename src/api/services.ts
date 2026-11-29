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
      const r = await api<any>(EP.studentAttendanceSummary, {
        method: 'POST',
        body: { SearchString: 'dashboardattendance', StudentUniqueID: studentId },
      });
      const info: any[] = r?.AttendanceInfo ?? [];
      const overall = pick(r?.AttendanceSummary ?? {}, [
        'TotalPresentPercentage',
        'TotalPresentPercentageTermWise',
        'PresentPercentage',
      ]);
      const PRESENT = new Set(['PRESENT', 'CONDONED', 'PRESENT CONDONED', 'DUTY LEAVE']);
      const SKIP = new Set(['', 'NA', 'N/A', 'NOT CONDUCTED', 'NOTCONDUCTED', 'UPCOMING', 'CANCELLED']);
      const courses = info.map((c) => {
        const dets: any[] = Array.isArray(c.AttendanceDetails) ? c.AttendanceDetails : [];
        const statuses = dets.map((d) => String(d.AttendanceStatus ?? '').trim().toUpperCase());
        const counted = statuses.filter((s) => !SKIP.has(s));
        const total = counted.length;
        const present = counted.filter((s) => PRESENT.has(s)).length;
        const percent = total ? (present / total) * 100 : 0;
        return {
          courseCode: String(c.CohortCode || c.CourseId || ''),
          courseName: c.CourseName ?? c.ModuleName ?? '',
          present,
          total,
          percent: Math.round(percent),
        };
      });
      return { overallPercent: Math.round(overall), courses };
    }),

  timetable: () =>
    liveOr<ClassSlot[]>('Timetable', [], async () => {
      const { studentId } = await ids();
      const now = new Date();
      const monday = new Date(now);
      monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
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
        const dayName = s.DayofWeekDetails?.DayOfWeekName ?? s.DayofWeekDetails?.DayOfWeekShortName ?? '';
        return {
          id: String(s.Id ?? s.TimeTableSlotId ?? i),
          day: String(dayName).slice(0, 3),
          start: to24h(s.SlotStartTime),
          end: to24h(s.SlotEndTime),
          courseCode: mod.ModuleCode ?? '',
          courseName: mod.ModuleName ?? 'Class',
          faculty: s.TeacherList?.[0]?.Name,
          room: fp.VenueName ?? fp.VenueCode,
          type: s.TimeTableSlotStatusName ?? 'Lecture',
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
      const r = await api<any>(`${EP.notifications}${encodeURIComponent(userId)}/30/0`);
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
