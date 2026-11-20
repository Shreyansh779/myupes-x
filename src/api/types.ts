// Domain models for MyUPES-X. Shapes approximate the recovered SLCM contract;
// fields are optional/loose so real responses deserialize without crashing.

export type Role = { id: string; name: string };

export interface StudentInfo {
  studentId: string;
  name: string;
  enrollmentNo: string;
  program: string;
  school?: string;
  campus?: string;
  term?: string;
  semester?: number;
  email?: string;
  phone?: string;
  photoUrl?: string | null;
  cgpa?: number;
}

export interface AttendanceCourse {
  courseCode: string;
  courseName: string;
  present: number;
  total: number;
  percent: number;
}
export interface AttendanceSummary {
  overallPercent: number;
  courses: AttendanceCourse[];
}

export interface ClassSlot {
  id: string;
  day: string; // Mon..Sun
  start: string; // HH:mm
  end: string;
  courseCode: string;
  courseName: string;
  faculty?: string;
  room?: string;
  type?: 'Lecture' | 'Lab' | 'Tutorial' | string;
}

export interface Circular {
  id: string;
  title: string;
  body?: string;
  category?: string;
  from?: string;
  date: string; // ISO
  unread?: boolean;
  attachmentUrl?: string | null;
  consentRequired?: boolean;
}

export interface CampusEvent {
  id: string;
  title: string;
  date: string; // ISO
  type: 'Holiday' | 'Exam' | 'Event' | 'Deadline' | string;
  description?: string;
}

export interface FeeRecord {
  id: string;
  head: string;
  amount: number;
  dueDate?: string;
  paid: boolean;
  receiptNo?: string;
  date?: string;
}
export interface FeeSummary {
  totalDue: number;
  currency: string;
  dues: FeeRecord[];
  history: FeeRecord[];
}

export interface AppNotification {
  id: string;
  title: string;
  body?: string;
  date: string;
  read?: boolean;
  icon?: string;
}

export interface Placement {
  id: string;
  company: string;
  role: string;
  ctc?: string;
  location?: string;
  deadline?: string;
  eligible?: boolean;
  applied?: boolean;
  logo?: string | null;
}

export interface CourseProgress {
  courseCode: string;
  courseName: string;
  credits: number;
  grade?: string;
  status: 'Completed' | 'Ongoing' | 'Upcoming' | string;
}

export interface ServiceRequest {
  id: string;
  type: string;
  subject: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed' | string;
  date: string;
}

export interface FeatureAccess {
  [key: string]: boolean;
}
