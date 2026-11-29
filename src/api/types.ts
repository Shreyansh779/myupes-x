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

export interface Session {
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  present: boolean;
}

export interface AttendanceCourse {
  courseCode: string;
  courseName: string;
  present: number;
  total: number;
  percent: number; // rounded down
  sessions: Session[]; // newest first
}
export interface AttendanceSummary {
  overallPercent: number;
  courses: AttendanceCourse[];
}

export interface ClassSlot {
  id: string;
  date: string; // yyyy-mm-dd
  start: string; // HH:mm
  end: string;
  courseCode: string;
  courseName: string;
  faculty?: string;
  room?: string;
  link?: string; // online class join URL
}

// --- LMS (Moodle) ---
export interface LmsCourse {
  id: number;
  name: string;
  short?: string;
  progress: number | null; // 0..100
}
export interface LmsDeadline {
  id: number;
  title: string;
  course: string;
  due: number; // epoch ms
  kind: string; // assign | quiz | event
  url: string | null;
}
export interface LmsGrade {
  courseId: number;
  grade: string | null; // formatted overall grade
  rawgrade: number | null;
}
export interface LmsModule {
  id: number;
  name: string;
  kind: string; // modname: resource, assign, url, folder, ...
  url: string | null;
  files: { name: string; url: string }[];
}
export interface LmsSection {
  id: number;
  name: string;
  modules: LmsModule[];
}
