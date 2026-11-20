/**
 * Endpoint map recovered by reverse-engineering the original MyUPES SLCM
 * app (RN/Hermes bytecode -> hbc-decompiler). Paths are factual; exact
 * request/response bodies for each are only fully verifiable against a live
 * student login, so the client is defensive and falls back to demo data.
 */

export const BASE_URL = 'https://myupes-beta.upes.ac.in/';

// Sub-url prefixes from the original config object.
export const SUB = {
  oneportal: 'sso/api/account/oauth2/', // SSO / OAuth2
  apigateway: 'apigateway/', // connect-portal + academics gateway
};

export const EP = {
  // --- Auth / SSO ---
  token: 'sso/api/account/oauth2/token', // POST ?client_id=&clientSecret= body {UserId,Password,Captcha:'-'}
  refreshToken: 'sso/user/oauth2/refresh-token',
  logout: 'sso/user/oauth2/logout',
  forgotPassword: 'idp/api/account/request/forgot-password',
  saveDeviceToken: 'notification/mobile/user-device-map',

  // --- User / bootstrap ---
  studentLoginBasicInfo: 'connect-portal/api/studentloginbasicinfo',
  featureAccess: 'api/featureaccess/0',

  // --- Profile / academic progress ---
  studentProfile: 'connect-portal/api/studentinformation/',
  profileFormConfig: 'connect-portal/api/studentprofileformconfiguration/',
  programProgress: 'connect-portal/api/studentprogramprogress/course-summary/',
  termWiseCourse: 'connect-portal/api/studentprogramprogress/term-wise-course/',
  specializationProgress:
    'connect-portal/api/studentprogramprogress/specialization-course-progress/',
  minorProgress: 'connect-portal/api/studentprogramprogress/minor-course-progress/',
  learningHours: 'connect-portal/api/studentprogramprogress/learning-summary/',
  allLearningHours: 'connect-portal/api/studentprogramprogress/learning-summary-all',

  // --- Attendance ---
  attendanceMasterData: 'attendance/api/attendancemasterdata',
  attendanceSummary: 'attendance/api/attendance/summary',
  studentAttendanceSummary: 'student-attendance/studentattendancesummary',

  // --- Timetable ---
  timetable: 'api/timetable',
  classCode: 'api/timetable/masters',

  // --- Calendar / events ---
  holidayEventList: 'api/calendareventlist',
  calendarEvents: 'api/calendarofevents',
  consolidatedCalendar: 'api/consolidatedcalendar',

  // --- Circulars / notices ---
  circularList: 'communication/api/circular/getlist',
  circularDetails: 'communication/api/circular/getcirculardetailsbystudentid',
  circularConsent: 'communication/api/circular/api/consent',
  addCircular: 'communication/create/circular/bystudent',

  // --- Service requests ---
  serviceRequest: 'communication/api/servicerequest',
  serviceRequestDropdowns: 'communication/api/servicerequest/dropdowns',
  serviceRequestPrereqForm:
    'communication/api/servicerequest/servicerequestprerequisiteform',

  // --- Finance / fees ---
  duePayments: 'financeintegrations/api/getstudentschedulepaywithdueamt',
  feeCart: 'financeintegrations/api/getoptionalmiscellaneousfees',
  addFeeCart: 'financeintegrations/api/poststudentfeecartandfeetype',
  removeFeeCart: 'financeintegrations/api/removeoptmiscfeeschedule',
  concessionFee: 'financeintegrations/api/concessionwithmultiplefeehead',
  saveConcession: 'financeintegrations/api/savestudentconcession',
  paymentHistory: 'financeintegrations/api/getfeereceipthistory',
  downloadReceipt: 'financeintegrations/api/downloadfeereceipthistory',
  taxInvoice: 'financeintegrations/api/gettaxinvoices',

  // --- Payment gateway (Paytm) ---
  paymentGateways: 'paymentgateway/api/payment/gateways',
  createOrder: 'paymentgateway/api/payment/transcation/create-order',
  paymentStatus: 'paymentgateway/api/payment/transcation/status',

  // --- Placements ---
  placementOpportunities: 'placement/api/studentplacement/fetchopportunitystd',
  validateEligibility: 'placement/api/studentplacement/validateeligiblitycriteria',
  addApplication: 'placement/api/studentplacement/addstudentapplication',
  placementCalendar: 'placement/api/placementcalendar/getplacementcalendardetails',
  applicantStatus: 'placement/api/applicantstatusmanagement',

  // --- Exam ---
  exam: 'integratons/api/data/exam-pro',

  // --- Docs ---
  downloadFile: 'docstorage/api/storage/downloadfile',

  // --- Notifications ---
  notifications: 'notification/bell/fetch/slcm/',
  notificationRead: 'notification/bell/read/',
} as const;

export type EndpointKey = keyof typeof EP;
