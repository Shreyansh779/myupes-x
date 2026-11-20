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

  // Timetable — live endpoint wired: POST api/timetable {ActivityCode, TimeTableContextDetails}
  // -> slots [{ SlotStartTime, SlotEndTime, SlotDate, ModuleList, TeacherList, ... }].
  // The context object is student-specific; falls back to demo until it matches.
  timetable: () =>
    liveOr<ClassSlot[]>(demo.demoTimetable, async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.timetable, {
        method: 'POST',
        body: { ActivityCode: '', TimeTableContextDetails: { StudentUniqueId: studentId } },
      });
      const arr: any[] = Array.isArray(r) ? r : (r?.Items ?? []);
      if (!arr.length) return demo.demoTimetable;
      return arr.map((s, i) => {
        const mod = s.ModuleList?.[0] ?? {};
        const day = s.DayofWeekDetails?.DayName ?? (s.SlotDate ? new Date(s.SlotDate).toLocaleDateString('en-US', { weekday: 'short' }) : '');
        return {
          id: String(s.Id ?? i),
          day: String(day).slice(0, 3),
          start: String(s.SlotStartTime ?? '').slice(0, 5),
          end: String(s.SlotEndTime ?? '').slice(0, 5),
          courseCode: mod.ModuleCode ?? mod.Code ?? '',
          courseName: mod.ModuleName ?? mod.Name ?? 'Class',
          faculty: s.TeacherList?.[0]?.Name,
          room: s.FloorPlanDetails?.RoomName ?? s.FloorPlanDetails?.Name,
          type: s.TimeTableSlotStatusName ?? 'Lecture',
        };
      });
    }),

  // Not available for this account's role (no live endpoint reachable) — demo only.
  placements: () => liveOr<Placement[]>(demo.demoPlacements, async () => demo.demoPlacements),
  serviceRequests: () => liveOr<ServiceRequest[]>(demo.demoServiceRequests, async () => demo.demoServiceRequests),
};
