import { api, sessionStore } from './client';
import * as demo from './demo';
import { EP } from './endpoints';
import type {
  AppNotification,
  AttendanceSummary,
  CampusEvent,
  ClassSlot,
  StudentInfo,
} from './types';

/** Run a live call; on any failure (incl. demo mode = no session) use demo data. */
async function liveOr<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

async function ids() {
  const s = await sessionStore.get();
  return { studentId: s?.studentId ?? '', userId: s?.userId ?? '' };
}

const num = (v: any): number => (typeof v === 'number' ? v : Number(v) || 0);
/** First numeric value among candidate keys on an object. */
const pick = (o: any, keys: string[]): number => {
  for (const k of keys) if (o?.[k] != null && !Number.isNaN(Number(o[k]))) return Number(o[k]);
  return 0;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** dd-MMM-yyyy (e.g. 21-Nov-2026). */
const fmtDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;

/** "11:00 AM" / "03:05 PM" -> "11:00" / "15:05". */
function to24h(s: any): string {
  const m = String(s ?? '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return String(s ?? '').slice(0, 5);
  let h = Number(m[1]);
  const ap = m[3]?.toUpperCase();
  if (ap === 'PM' && h !== 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

export const svc = {
  profile: () =>
    liveOr<StudentInfo>(demo.demoStudent, async () => {
      const r = await api<any>(EP.studentLoginBasicInfo);
      const it = r?.Items?.[0] ?? r?.Item ?? r;
      if (!it) return demo.demoStudent;
      const name = [it.FirstName, it.MiddleName, it.LastName].filter(Boolean).join(' ').trim();
      return {
        studentId: String(it.StudentId ?? it.GlobalId ?? ''),
        name: name || demo.demoStudent.name,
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

  // Attendance — POST student-attendance/studentattendancesummary {StudentUniqueID}
  //   -> { AttendanceInfo:[{CourseName, CohortCode, AttendanceDetails[], ...}],
  //        AttendanceSummary:{ TotalPresentPercentage, ... } }
  attendance: () =>
    liveOr<AttendanceSummary>(demo.demoAttendance, async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.studentAttendanceSummary, {
        method: 'POST',
        body: { StudentUniqueID: studentId },
      });
      const info: any[] = r?.AttendanceInfo ?? [];
      const overall = pick(r?.AttendanceSummary ?? {}, [
        'TotalPresentPercentage',
        'TotalPresentPercentageTermWise',
        'PresentPercentage',
      ]);
      const courses = info.map((c) => {
        // present/total/percent can live on the course row or aggregated in AttendanceDetails
        const agg = Array.isArray(c.AttendanceDetails)
          ? c.AttendanceDetails.reduce(
              (a: any, d: any) => ({
                p: a.p + pick(d, ['PresentCount', 'TotalPresent', 'Present', 'AttendedSession', 'AttendedCount']),
                t: a.t + pick(d, ['TotalSession', 'TotalSessionCount', 'ConductedSession', 'TotalClasses', 'Total']),
              }),
              { p: 0, t: 0 },
            )
          : { p: 0, t: 0 };
        let present = pick(c, ['TotalPresent', 'PresentCount', 'Present', 'AttendedSession', 'AttendedCount']) || agg.p;
        let total = pick(c, ['TotalSession', 'TotalSessionCount', 'ConductedSession', 'TotalClasses', 'Total']) || agg.t;
        let percent = pick(c, ['PresentPercentage', 'AttendancePercentage', 'Percentage']);
        if (!percent && total) percent = (present / total) * 100;
        return {
          courseCode: String(c.CohortCode ?? c.CourseCode ?? c.CourseId ?? ''),
          courseName: c.CourseName ?? c.ModuleName ?? '',
          present: Math.round(present),
          total: Math.round(total),
          percent: Math.round(percent),
        };
      });
      return {
        overallPercent: Math.round(overall),
        courses: courses.length ? courses : demo.demoAttendance.courses,
      };
    }),

  // Timetable — POST api/timetable { ActivityCode:"studentdashboard",
  //   TimeTableContextDetails:{ SlotStartDate, SlotEndDate (dd-MMM-yyyy), StudentCode } }
  timetable: () =>
    liveOr<ClassSlot[]>(demo.demoTimetable, async () => {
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
      if (!arr.length) return demo.demoTimetable;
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

  // Events — POST api/calendareventlist {StudentUniqueId} -> [{Name, Type, StartDate, EndDate}]
  events: () =>
    liveOr<CampusEvent[]>(demo.demoEvents, async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.holidayEventList, { method: 'POST', body: { StudentUniqueId: studentId } });
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? []);
      if (!arr.length) return demo.demoEvents;
      return arr.map((e, i) => ({
        id: String(e.Id ?? e.EventId ?? i),
        title: e.Name ?? e.Title ?? 'Event',
        date: e.StartDate ?? e.Date ?? new Date().toISOString(),
        type: e.Type ?? e.SubType ?? 'Event',
        description: e.SubType ?? e.Description,
      }));
    }),

  notifications: () =>
    liveOr<AppNotification[]>(demo.demoNotifications, async () => {
      const { userId } = await ids();
      const r = await api<any>(`${EP.notifications}${encodeURIComponent(userId)}/30/0`);
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? r?.data ?? []);
      if (!arr.length) return demo.demoNotifications;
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
