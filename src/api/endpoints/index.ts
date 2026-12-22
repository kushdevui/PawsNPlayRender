// One function per endpoint. Screens use these through TanStack Query hooks,
// never axios directly. Same code works with mocks and with the real backend.
// Responses pass through ../normalize so a server shape that differs from the contract
// never crashes a screen (missing fields get defaults + a dev warning).
import { appendFile, multipartConfig, type LocalFile } from '@/lib/attachments';
import { API_URL, USE_MOCKS, api, getAccessToken } from '../client';
import {
  normalizeAuth, normalizeAvailability, normalizeOtpVerify, normalizeDateRule, normalizeNotice, normalizeBilling, normalizeBooking, normalizeChecklist, normalizeChecklistListItem, normalizeCurrentWaiver, normalizeDashboard, normalizeDog, normalizeOccupancy,
  normalizeQuestionnaire, normalizeQuestionnaireListItem, normalizeSettings, normalizeUser, normalizeWaiver, normalizeWaiverListItem,
  normalizeWaiverReceipt,
} from '../normalize';
import type {
  ApiList, AuthResponse, BillingSummary, Booking, BookingFilters, BookingInput, BookingStatus, PaymentInput,
  Availability, BookingRequestInput, OtpProvider, OtpVerifyResult, DateRule, DateRuleInput, Notice, NoticeInput, MyBookingScope, OwnerDogInput,
  Checklist, ChecklistFilters, ChecklistListItem, ChecklistReceipt, ChecklistStatus, ChecklistSubmission,
  DashboardStats, Dog, DogInput, DogStatus, FacilitySettings, ListParams, OccupancyCalendar, Questionnaire, QuestionnaireAnswers,
  QuestionnaireFilters, QuestionnaireListItem, QuestionnaireReceipt, QuestionnaireUpdate, Role, User, UserStatus, CurrentWaiver,
  Waiver, WaiverFilters, WaiverListItem, WaiverReceipt, WaiverSubmission, WaiverUpdate,
} from '../types';

/** Unwrap `{ data }` (or a bare object, if the server skips the envelope). */
const item = <T>(p: Promise<{ data: any }>, map: (raw: any) => T = (x) => x as T) =>
  p.then((r) => map(r.data && typeof r.data === 'object' && 'data' in r.data ? r.data.data : r.data));

/** Unwrap `{ data: [], meta }` (or a bare array). */
const list = <T>(p: Promise<{ data: any }>, map: (raw: any) => T = (x) => x as T): Promise<ApiList<T>> =>
  p.then((r) => {
    const body = r.data;
    const rows: any[] = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
    const meta = body?.meta ?? { total: rows.length, page: 1, limit: rows.length };
    return { data: rows.map(map), meta };
  });

export const authApi = {
  login: (email: string, password: string) => item<AuthResponse>(api.post('/auth/login', { email, password }), normalizeAuth),
  register: (body: { name: string; email: string; password: string; phone?: string }) =>
    item<AuthResponse>(api.post('/auth/register', body), normalizeAuth),
  refresh: (refreshToken: string) => item<{ accessToken: string }>(api.post('/auth/refresh', { refreshToken })),
  logout: () => item<{ success: boolean }>(api.post('/auth/logout')),
  me: () => item<User>(api.get('/me'), normalizeUser),
  updateMe: (body: Partial<Pick<User, 'name' | 'phone' | 'avatarUrl'>>) => item<User>(api.patch('/me', body), normalizeUser),
  // Phone + OTP login (spec §7.17). Email + password login above keeps working.
  otpConfig: () => item<{ provider: OtpProvider }>(api.get('/auth/otp/config')),
  /** dev provider only (Firebase sends its own code). */
  otpRequest: (phone: string) => item<{ sent: boolean; resendAfterSeconds: number }>(api.post('/auth/otp/request', { phone })),
  otpVerify: (body: { firebaseIdToken: string } | { phone: string; code: string }) =>
    item<OtpVerifyResult>(api.post('/auth/otp/verify', body), normalizeOtpVerify),
  otpSignup: (body: { signupToken: string; name: string; email: string }) =>
    item<AuthResponse>(api.post('/auth/otp/signup', body), normalizeAuth),
};

export const usersApi = {
  list: (params?: ListParams & { role?: Role; status?: UserStatus; search?: string }) =>
    list<User>(api.get('/users', { params }), normalizeUser),
  get: (id: string) => item<User>(api.get(`/users/${id}`), normalizeUser),
  update: (id: string, body: { role?: Role; status?: UserStatus }) => item<User>(api.patch(`/users/${id}`, body), normalizeUser),
};

export const dogsApi = {
  list: (params?: ListParams & { search?: string; status?: DogStatus }) => list<Dog>(api.get('/dogs', { params }), normalizeDog),
  get: (id: string) => item<Dog>(api.get(`/dogs/${id}`), normalizeDog),
  create: (body: DogInput) => item<Dog>(api.post('/dogs', body), normalizeDog),
  update: (id: string, body: Partial<DogInput>) => item<Dog>(api.patch(`/dogs/${id}`, body), normalizeDog),
};

export const bookingsApi = {
  list: (params?: ListParams & BookingFilters) => list<Booking>(api.get('/bookings', { params }), normalizeBooking),
  get: (id: string) => item<Booking>(api.get(`/bookings/${id}`), normalizeBooking),
  create: (body: BookingInput) => item<Booking>(api.post('/bookings', body), normalizeBooking),
  update: (id: string, body: Partial<BookingInput>) => item<Booking>(api.patch(`/bookings/${id}`, body), normalizeBooking),
  setStatus: (id: string, status: Exclude<BookingStatus, 'pending'>) =>
    item<Booking>(api.patch(`/bookings/${id}/status`, { status }), normalizeBooking),
  addPayment: (id: string, body: PaymentInput) => item<Booking>(api.post(`/bookings/${id}/payments`, body), normalizeBooking),
  removePayment: (id: string, paymentId: string) =>
    item<Booking>(api.delete(`/bookings/${id}/payments/${paymentId}`), normalizeBooking),
};

/**
 * The dog parent's own dogs and stays (role user, BACKEND_API_SPEC §7.15). Everything is scoped to their dogs
 * on the server; payments are view only. Availability is day-level (available / few / full).
 */
export const customerApi = {
  dogs: () => list<Dog>(api.get('/me/dogs'), normalizeDog),
  dog: (id: string) => item<Dog>(api.get(`/me/dogs/${id}`), normalizeDog),
  createDog: (body: OwnerDogInput) => item<Dog>(api.post('/me/dogs', body), normalizeDog),
  updateDog: (id: string, body: Partial<OwnerDogInput>) => item<Dog>(api.patch(`/me/dogs/${id}`, body), normalizeDog),
  bookings: (scope: MyBookingScope = 'all') => list<Booking>(api.get('/me/bookings', { params: { scope } }), normalizeBooking),
  booking: (id: string) => item<Booking>(api.get(`/me/bookings/${id}`), normalizeBooking),
  requestBooking: (body: BookingRequestInput) => item<Booking>(api.post('/me/bookings', body), normalizeBooking),
  /** Withdraw a request, or cancel a confirmed stay at least 24 hours before check-in. */
  cancelBooking: (id: string) => item<Booking>(api.post(`/me/bookings/${id}/cancel`), normalizeBooking),
  /** Local dates [from, to), 'YYYY-MM-DD'. */
  availability: (from: string, to: string) =>
    item<Availability>(api.get('/availability', { params: { from, to } }), normalizeAvailability),
};

/** Closed dates and special capacity (BACKEND_API_SPEC §7.16). Read: admin + staff. Change: admin. */
export const calendarRulesApi = {
  list: (params?: { from?: string; to?: string }) => list<DateRule>(api.get('/calendar-rules', { params }), normalizeDateRule),
  create: (body: DateRuleInput) => item<DateRule>(api.post('/calendar-rules', body), normalizeDateRule),
  remove: (id: string) => api.delete(`/calendar-rules/${id}`),
};

/** Notice board: everyone signed in reads (dog parents get current notices); admin posts, edits, deletes. */
export const noticesApi = {
  list: () => list<Notice>(api.get('/notices'), normalizeNotice),
  create: (body: NoticeInput) => item<Notice>(api.post('/notices', body), normalizeNotice),
  update: (id: string, body: Partial<NoticeInput>) => item<Notice>(api.patch(`/notices/${id}`, body), normalizeNotice),
  remove: (id: string) => api.delete(`/notices/${id}`),
};

export const settingsApi = {
  get: () => item<FacilitySettings>(api.get('/settings'), normalizeSettings),
  update: (body: Partial<FacilitySettings>) => item<FacilitySettings>(api.patch('/settings', body), normalizeSettings),
};

export const adminApi = {
  dashboard: () => item<DashboardStats>(api.get('/admin/dashboard'), normalizeDashboard),
  /** Billing for stays checking in within [from, to) (ISO). */
  billing: (from: string, to: string) =>
    item<BillingSummary>(api.get('/admin/billing', { params: { from, to } }), normalizeBilling),
  /** Per-day occupancy for local dates [from, to), 'YYYY-MM-DD'. */
  occupancy: (from: string, to: string) =>
    item<OccupancyCalendar>(api.get('/admin/occupancy', { params: { from, to } }), normalizeOccupancy),
};

/**
 * "Know Your Dog" questionnaires (BACKEND_API_SPEC §7.12).
 * submit: public form (no login), multipart `answers` (JSON string), `website` (honeypot), `documents` files.
 * list / get: admin + staff. update (status, linked dog): admin.
 */
export const questionnairesApi = {
  list: (params?: ListParams & QuestionnaireFilters) =>
    list<QuestionnaireListItem>(api.get('/questionnaires', { params }), normalizeQuestionnaireListItem),
  get: (id: string) => item<Questionnaire>(api.get(`/questionnaires/${id}`), normalizeQuestionnaire),
  update: (id: string, body: QuestionnaireUpdate) => item<Questionnaire>(api.patch(`/questionnaires/${id}`, body), normalizeQuestionnaire),
  submit: async (answers: QuestionnaireAnswers, files: LocalFile[], website = '') => {
    const form = new FormData();
    form.append('answers', JSON.stringify(answers));
    form.append('website', website);
    for (const file of files) await appendFile(form, 'documents', file);
    return item<QuestionnaireReceipt>(api.post('/questionnaires', form, multipartConfig()));
  },
};

/**
 * Drop-off checklists (BACKEND_API_SPEC §7.14). submit: public JSON (no login). list / get: admin + staff.
 * update (Mark reviewed): admin.
 */
export const checklistsApi = {
  submit: (body: ChecklistSubmission) => item<ChecklistReceipt>(api.post('/checklists', body)),
  list: (params?: ListParams & ChecklistFilters) =>
    list<ChecklistListItem>(api.get('/checklists', { params }), normalizeChecklistListItem),
  get: (id: string) => item<Checklist>(api.get(`/checklists/${id}`), normalizeChecklist),
  update: (id: string, body: { status: ChecklistStatus }) =>
    item<Checklist>(api.patch(`/checklists/${id}`, body), normalizeChecklist),
};

/**
 * "Boarding Consent & Waiver". The text is owned and versioned by the server (GET /waivers/current);
 * submit is public (JSON, one call). list / get: admin + staff. update (linked dog / form): admin.
 */
export const waiversApi = {
  current: () => item<CurrentWaiver>(api.get('/waivers/current'), normalizeCurrentWaiver),
  submit: (body: WaiverSubmission) => item<WaiverReceipt>(api.post('/waivers', body), normalizeWaiverReceipt),
  list: (params?: ListParams & WaiverFilters) => list<WaiverListItem>(api.get('/waivers', { params }), normalizeWaiverListItem),
  get: (id: string) => item<Waiver>(api.get(`/waivers/${id}`), normalizeWaiver),
  update: (id: string, body: WaiverUpdate) => item<Waiver>(api.patch(`/waivers/${id}`, body), normalizeWaiver),
  /** Printable HTML of a signed waiver, opened in the browser. The browser can't send our header, so the token
   *  goes in the query string. null in mock mode (there is no server to render it). */
  documentUrl: (id: string): string | null => {
    if (USE_MOCKS) return null;
    const token = getAccessToken();
    return `${API_URL}/waivers/${encodeURIComponent(id)}/document${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  },
};
