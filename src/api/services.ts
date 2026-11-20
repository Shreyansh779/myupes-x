import { api } from './client';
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

/** Try the live endpoint; on any failure fall back to demo data so the UI
 *  always has something to render. `map` adapts the raw response. */
async function liveOr<T>(
  fallback: T,
  path: string,
  map: (raw: any) => T,
  opts?: Parameters<typeof api>[1],
): Promise<T> {
  try {
    return map(await api<any>(path, opts));
  } catch {
    return fallback;
  }
}

export const svc = {
  profile: () =>
    liveOr<StudentInfo>(demo.demoStudent, EP.studentLoginBasicInfo, (r) => ({
      ...demo.demoStudent,
      ...r,
      name: r?.name ?? r?.StudentName ?? demo.demoStudent.name,
    })),

  attendance: () =>
    liveOr<AttendanceSummary>(demo.demoAttendance, EP.attendanceSummary, (r) =>
      r?.courses ? r : demo.demoAttendance,
    ),

  timetable: () =>
    liveOr<ClassSlot[]>(demo.demoTimetable, EP.timetable, (r) =>
      Array.isArray(r) && r.length ? r : demo.demoTimetable,
    ),

  circulars: () =>
    liveOr<Circular[]>(demo.demoCirculars, EP.circularList, (r) =>
      Array.isArray(r) ? r : (r?.data ?? demo.demoCirculars),
    ),

  events: () =>
    liveOr<CampusEvent[]>(demo.demoEvents, EP.calendarEvents, (r) =>
      Array.isArray(r) ? r : demo.demoEvents,
    ),

  fees: () =>
    liveOr<FeeSummary>(demo.demoFees, EP.duePayments, (r) =>
      r?.dues ? r : demo.demoFees,
    ),

  notifications: () =>
    liveOr<AppNotification[]>(demo.demoNotifications, EP.notifications, (r) =>
      Array.isArray(r) ? r : (r?.data ?? demo.demoNotifications),
    ),

  placements: () =>
    liveOr<Placement[]>(demo.demoPlacements, EP.placementOpportunities, (r) =>
      Array.isArray(r) ? r : demo.demoPlacements,
    ),

  progress: () =>
    liveOr<CourseProgress[]>(demo.demoProgress, EP.programProgress, (r) =>
      Array.isArray(r) ? r : demo.demoProgress,
    ),

  serviceRequests: () =>
    liveOr<ServiceRequest[]>(demo.demoServiceRequests, EP.serviceRequest, (r) =>
      Array.isArray(r) ? r : demo.demoServiceRequests,
    ),
};
