import { api, sessionStore } from './client';
import * as demo from './demo';
import { EP } from './endpoints';
import type {
  AppNotification,
  AttendanceSummary,
  CampusEvent,
  Circular,
  ClassSlot,
  CourseProgress,
  FeeSummary,
  Placement,
  ServiceRequest,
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Format a date as dd-MMM-yyyy (e.g. 21-Nov-2026) — the API's expected format. */
const fmtDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;

/** "11:00 AM" / "03:05 PM" -> "11:00" / "15:05" (24h, for display + correct sort). */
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

  attendance: () =>
    liveOr<AttendanceSummary>(demo.demoAttendance, async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.studentAttendanceSummary, {
        method: 'POST',
        body: { StudentUniqueID: studentId },
      });
      const info: any[] = r?.AttendanceInfo ?? [];
      const overall = num(r?.AttendanceSummary?.TotalPresentPercentage);
      const courses = info.map((c) => {
        const present = num(c.TotalPresent ?? c.PresentCount ?? c.AttendedSession);
        const total = num(c.TotalSession ?? c.TotalSessionCount ?? c.ConductedSession);
        const percent = num(c.PresentPercentage ?? (total ? (present / total) * 100 : 0));
        return {
          courseCode: String(c.CohortCode ?? c.CourseCode ?? c.CourseId ?? ''),
          courseName: c.CourseName ?? '',
          present,
          total,
          percent: Math.round(percent),
        };
      });
      return { overallPercent: Math.round(overall), courses: courses.length ? courses : demo.demoAttendance.courses };
    }),

  fees: () =>
    liveOr<FeeSummary>(demo.demoFees, async () => {
      const { studentId } = await ids();
      const r = await api<any>(`${EP.duePayments}?StudentID=${encodeURIComponent(studentId)}`);
      const item = r?.Item ?? r;
      const dueTotal = num(item?.OutstandingAmount);
      const schedule: any[] = item?.StudentSchedulePayment ?? [];
      const dues = schedule.map((p, i) => ({
        id: String(p.Id ?? p.ScheduleId ?? i),
        head: p.FeeHeadName ?? p.ScheduleName ?? p.Particulars ?? 'Fee',
        amount: num(p.DueAmount ?? p.Amount ?? p.PayableAmount),
        dueDate: p.DueDate,
        paid: false,
      }));
      return {
        totalDue: dueTotal,
        currency: '₹',
        dues: dues.length ? dues : demo.demoFees.dues,
        history: demo.demoFees.history,
      };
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

  progress: () =>
    liveOr<CourseProgress[]>(demo.demoProgress, async () => {
      const { studentId } = await ids();
      const r = await api<any>(`${EP.programProgress}${encodeURIComponent(studentId)}`);
      const arr: any[] = r?.Items ?? r?.Item ?? (Array.isArray(r) ? r : []);
      if (!arr.length) return demo.demoProgress;
      return arr.map((c) => ({
        courseCode: c.CourseCode ?? '',
        courseName: c.CourseName ?? '',
        credits: num(c.Credits ?? c.Credit),
        grade: c.Grade,
        status: c.Status ?? (c.Grade ? 'Completed' : 'Ongoing'),
      }));
    }),

  // Events — confirmed live: POST api/calendareventlist {StudentUniqueId}
  // -> [{ Name, Type, StartDate, EndDate, SubType, ... }]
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

  // Circulars — live: POST communication/api/circular/getlist {StudentUniqueId}
  circulars: () =>
    liveOr<Circular[]>(demo.demoCirculars, async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.circularList, { method: 'POST', body: { StudentUniqueId: studentId } });
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? r?.data ?? []);
      if (!arr.length) return demo.demoCirculars;
      return arr.map((c, i) => ({
        id: String(c.Id ?? c.CircularId ?? c.CommunicationId ?? i),
        title: c.Title ?? c.Subject ?? c.CircularName ?? c.Name ?? 'Circular',
        body: c.Description ?? c.Body ?? c.Content,
        category: c.CategoryName ?? c.Category ?? c.Type,
        from: c.CreatedBy ?? c.SenderName ?? c.From ?? c.PublishedBy,
        date: c.CreatedDate ?? c.PublishDate ?? c.Date ?? new Date().toISOString(),
        unread: !(c.IsRead ?? c.Read ?? false),
        consentRequired: !!(c.IsConsentRequired ?? c.ConsentRequired),
      }));
    }),

  // Timetable — confirmed live: POST api/timetable
  //   { ActivityCode:"studentdashboard",
  //     TimeTableContextDetails:{ SlotStartDate, SlotEndDate (dd-MMM-yyyy), StudentCode:<GUID> } }
  //   -> slots [{ SlotDate, SlotStartTime, SlotEndTime, ModuleList, TeacherList, ... }]
  timetable: () =>
    liveOr<ClassSlot[]>(demo.demoTimetable, async () => {
      const { studentId } = await ids();
      // Current week (Mon → Sun) so the day selector has the whole week.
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
          day: String(dayName).slice(0, 3), // "Monday" -> "Mon"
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

  // Not available for this account's role (no live endpoint reachable) — demo only.
  placements: () => liveOr<Placement[]>(demo.demoPlacements, async () => demo.demoPlacements),
  serviceRequests: () => liveOr<ServiceRequest[]>(demo.demoServiceRequests, async () => demo.demoServiceRequests),
};
