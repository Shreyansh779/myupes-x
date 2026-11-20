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

  // Endpoints whose exact request/response contract isn't fully confirmed yet —
  // live-first, demo on failure, so the UI always renders.
  timetable: () =>
    liveOr<ClassSlot[]>(demo.demoTimetable, async () => {
      const { studentId } = await ids();
      const r = await api<any>(EP.timetable, { method: 'POST', body: { StudentUniqueID: studentId } });
      const arr: any[] = r?.Items ?? (Array.isArray(r) ? r : []);
      if (!arr.length) return demo.demoTimetable;
      return arr.map((c, i) => ({
        id: String(c.Id ?? i),
        day: (c.Day ?? c.DayName ?? '').slice(0, 3),
        start: c.StartTime ?? c.FromTime ?? '',
        end: c.EndTime ?? c.ToTime ?? '',
        courseCode: c.CourseCode ?? '',
        courseName: c.CourseName ?? '',
        faculty: c.FacultyName,
        room: c.RoomName ?? c.Room,
        type: c.SessionType ?? 'Lecture',
      }));
    }),

  circulars: () => liveOr<Circular[]>(demo.demoCirculars, async () => demo.demoCirculars),
  events: () => liveOr<CampusEvent[]>(demo.demoEvents, async () => demo.demoEvents),
  placements: () => liveOr<Placement[]>(demo.demoPlacements, async () => demo.demoPlacements),
  serviceRequests: () => liveOr<ServiceRequest[]>(demo.demoServiceRequests, async () => demo.demoServiceRequests),
};
