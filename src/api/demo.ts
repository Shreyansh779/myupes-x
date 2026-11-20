// Rich demo data so the app is fully explorable without a live student login.
// Used as a graceful fallback when the real API is unreachable/unauthorized.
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

const iso = (d: number) => new Date(Date.now() + d * 86400000).toISOString();

export const demoStudent: StudentInfo = {
  studentId: '500107842',
  name: 'Aarav Mehta',
  enrollmentNo: 'R2142220078',
  program: 'B.Tech CSE · AI & ML',
  school: 'School of Computer Science',
  campus: 'Dehradun Campus',
  term: 'Autumn 2025–26',
  semester: 5,
  email: 'aarav.500107842@stu.upes.ac.in',
  phone: '+91 90000 12345',
  photoUrl: null,
  cgpa: 8.74,
};

export const demoAttendance: AttendanceSummary = {
  overallPercent: 86,
  courses: [
    { courseCode: 'CSEG2011', courseName: 'Design & Analysis of Algorithms', present: 28, total: 32, percent: 88 },
    { courseCode: 'CSAI3001', courseName: 'Machine Learning', present: 30, total: 33, percent: 91 },
    { courseCode: 'CSEG2015', courseName: 'Operating Systems', present: 24, total: 30, percent: 80 },
    { courseCode: 'CSEG2019', courseName: 'Computer Networks', present: 22, total: 28, percent: 79 },
    { courseCode: 'MATH2004', courseName: 'Probability & Statistics', present: 26, total: 29, percent: 90 },
    { courseCode: 'CSAI3010', courseName: 'Deep Learning Lab', present: 14, total: 15, percent: 93 },
  ],
};

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const demoTimetable: ClassSlot[] = [
  { id: '1', day: 'Mon', start: '09:00', end: '10:00', courseCode: 'CSAI3001', courseName: 'Machine Learning', faculty: 'Dr. R. Nair', room: 'B-204', type: 'Lecture' },
  { id: '2', day: 'Mon', start: '10:00', end: '11:00', courseCode: 'CSEG2011', courseName: 'DAA', faculty: 'Dr. S. Kapoor', room: 'B-204', type: 'Lecture' },
  { id: '3', day: 'Mon', start: '11:30', end: '13:30', courseCode: 'CSAI3010', courseName: 'Deep Learning Lab', faculty: 'Dr. P. Shah', room: 'Lab-7', type: 'Lab' },
  { id: '4', day: 'Tue', start: '09:00', end: '10:00', courseCode: 'CSEG2015', courseName: 'Operating Systems', faculty: 'Dr. A. Verma', room: 'C-110', type: 'Lecture' },
  { id: '5', day: 'Tue', start: '10:00', end: '11:00', courseCode: 'CSEG2019', courseName: 'Computer Networks', faculty: 'Dr. M. Rao', room: 'C-110', type: 'Lecture' },
  { id: '6', day: 'Wed', start: '09:00', end: '10:00', courseCode: 'MATH2004', courseName: 'Probability & Stats', faculty: 'Dr. K. Iyer', room: 'A-301', type: 'Lecture' },
  { id: '7', day: 'Wed', start: '11:00', end: '12:00', courseCode: 'CSAI3001', courseName: 'Machine Learning', faculty: 'Dr. R. Nair', room: 'B-204', type: 'Tutorial' },
  { id: '8', day: 'Thu', start: '09:00', end: '11:00', courseCode: 'CSEG2015', courseName: 'OS Lab', faculty: 'Dr. A. Verma', room: 'Lab-3', type: 'Lab' },
  { id: '9', day: 'Thu', start: '14:00', end: '15:00', courseCode: 'CSEG2011', courseName: 'DAA', faculty: 'Dr. S. Kapoor', room: 'B-204', type: 'Lecture' },
  { id: '10', day: 'Fri', start: '09:00', end: '10:00', courseCode: 'CSEG2019', courseName: 'Computer Networks', faculty: 'Dr. M. Rao', room: 'C-110', type: 'Lecture' },
  { id: '11', day: 'Fri', start: '10:00', end: '11:00', courseCode: 'MATH2004', courseName: 'Probability & Stats', faculty: 'Dr. K. Iyer', room: 'A-301', type: 'Tutorial' },
];
export const demoDays = days;

export const demoCirculars: Circular[] = [
  { id: 'c1', title: 'Mid-Semester Exam Datesheet — Autumn 2025', category: 'Examination', from: 'Controller of Examinations', date: iso(-1), unread: true, consentRequired: false, body: 'The mid-semester examinations will commence from 6 October 2025. Hall tickets will be available 48 hours prior on the student portal. Carry your ID card to every exam.' },
  { id: 'c2', title: 'TechnoVation 2025 — Annual Hackathon Registrations Open', category: 'Events', from: 'Student Affairs', date: iso(-2), unread: true, body: 'Register your team of up to 4 for the flagship 36-hour hackathon. ₹2L prize pool. Last date: 28 Sept.' },
  { id: 'c3', title: 'Library Fine Waiver Week', category: 'General', from: 'Central Library', date: iso(-4), body: 'Return overdue books this week to get all fines waived.' },
  { id: 'c4', title: 'Fee Payment Reminder — Semester V', category: 'Finance', from: 'Accounts Office', date: iso(-6), consentRequired: true, body: 'Kindly clear the pending semester fee before 30 Sept to avoid a late fee of ₹500/day.' },
  { id: 'c5', title: 'Guest Lecture: Building LLMs at Scale', category: 'Academics', from: 'Dept. of AI & ML', date: iso(-8), body: 'Open to all CSE students. Venue: Auditorium, 3 PM.' },
];

export const demoEvents: CampusEvent[] = [
  { id: 'e1', title: 'Gandhi Jayanti', date: iso(5), type: 'Holiday' },
  { id: 'e2', title: 'Mid-Sem Exams Begin', date: iso(12), type: 'Exam' },
  { id: 'e3', title: 'Project Synopsis Submission', date: iso(3), type: 'Deadline', description: 'Submit via the capstone portal' },
  { id: 'e4', title: 'Cultural Fest — UURJA', date: iso(20), type: 'Event' },
  { id: 'e5', title: 'Diwali Break', date: iso(30), type: 'Holiday' },
];

export const demoFees: FeeSummary = {
  totalDue: 142500,
  currency: '₹',
  dues: [
    { id: 'f1', head: 'Semester V Tuition Fee', amount: 125000, dueDate: iso(9), paid: false },
    { id: 'f2', head: 'Hostel & Mess (Q3)', amount: 15000, dueDate: iso(9), paid: false },
    { id: 'f3', head: 'Exam Fee', amount: 2500, dueDate: iso(9), paid: false },
  ],
  history: [
    { id: 'h1', head: 'Semester IV Tuition Fee', amount: 125000, paid: true, receiptNo: 'RC-2024-88123', date: iso(-120) },
    { id: 'h2', head: 'Hostel & Mess (Q2)', amount: 15000, paid: true, receiptNo: 'RC-2024-88999', date: iso(-120) },
    { id: 'h3', head: 'Semester III Tuition Fee', amount: 120000, paid: true, receiptNo: 'RC-2023-77410', date: iso(-300) },
  ],
};

export const demoNotifications: AppNotification[] = [
  { id: 'n1', title: 'Attendance below 80% in Computer Networks', body: 'You are at 79%. Attend the next 3 classes to recover.', date: iso(0), read: false, icon: 'alert-circle' },
  { id: 'n2', title: 'New circular: Mid-Sem Datesheet', date: iso(-1), read: false, icon: 'megaphone' },
  { id: 'n3', title: 'Fee due in 9 days', body: '₹1,42,500 pending for Semester V', date: iso(-1), read: true, icon: 'card' },
  { id: 'n4', title: 'ML assignment graded: 19/20', date: iso(-2), read: true, icon: 'school' },
  { id: 'n5', title: 'Placement drive: Microsoft', body: 'Eligibility check open now', date: iso(-3), read: true, icon: 'briefcase' },
];

export const demoPlacements: Placement[] = [
  { id: 'p1', company: 'Microsoft', role: 'SDE Intern', ctc: '₹1,10,000/mo', location: 'Hyderabad', deadline: iso(4), eligible: true, applied: false },
  { id: 'p2', company: 'Google', role: 'STEP Intern', ctc: '₹1,25,000/mo', location: 'Bengaluru', deadline: iso(7), eligible: true, applied: true },
  { id: 'p3', company: 'Zomato', role: 'Data Analyst', ctc: '₹12 LPA', location: 'Gurugram', deadline: iso(10), eligible: false, applied: false },
  { id: 'p4', company: 'Deloitte', role: 'Analyst', ctc: '₹9 LPA', location: 'Pune', deadline: iso(14), eligible: true, applied: false },
];

export const demoProgress: CourseProgress[] = [
  { courseCode: 'CSEG1011', courseName: 'Programming in C', credits: 4, grade: 'A', status: 'Completed' },
  { courseCode: 'CSEG1021', courseName: 'Data Structures', credits: 4, grade: 'A+', status: 'Completed' },
  { courseCode: 'CSEG2011', courseName: 'Design & Analysis of Algorithms', credits: 4, status: 'Ongoing' },
  { courseCode: 'CSAI3001', courseName: 'Machine Learning', credits: 4, status: 'Ongoing' },
  { courseCode: 'CSAI4001', courseName: 'Natural Language Processing', credits: 3, status: 'Upcoming' },
];

export const demoServiceRequests: ServiceRequest[] = [
  { id: 's1', type: 'Bonafide Certificate', subject: 'For passport application', status: 'In Progress', date: iso(-2) },
  { id: 's2', type: 'Transcript', subject: 'Semester IV transcript', status: 'Resolved', date: iso(-15) },
  { id: 's3', type: 'ID Card Reissue', subject: 'Lost ID card', status: 'Open', date: iso(-1) },
];

export const demoQuickLinks = [
  { key: 'attendance', label: 'Attendance', icon: 'checkmark-done-circle', grad: 'mint', route: '/attendance' },
  { key: 'timetable', label: 'Timetable', icon: 'calendar', grad: 'ocean', route: '/timetable' },
  { key: 'fees', label: 'Fees & Pay', icon: 'card', grad: 'amber', route: '/fees' },
  { key: 'circulars', label: 'Circulars', icon: 'megaphone', grad: 'violet', route: '/circulars' },
  { key: 'events', label: 'Events', icon: 'sparkles', grad: 'sunset', route: '/calendar' },
  { key: 'placements', label: 'Placements', icon: 'briefcase', grad: 'ocean', route: '/placements' },
  { key: 'progress', label: 'Progress', icon: 'school', grad: 'violet', route: '/progress' },
  { key: 'requests', label: 'Requests', icon: 'help-buoy', grad: 'brand', route: '/service-requests' },
] as const;
