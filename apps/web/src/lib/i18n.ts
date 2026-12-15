import type { ErrorCode } from '@shlenpower/contracts';
import { publicEnv } from '@/lib/env';

export type Locale = 'en' | 'ar';

type ErrorMessages = Record<ErrorCode, string>;

export type Messages = {
  brand: string;
  brandLine: string;
  tagline: string;
  yourEmail: string;
  emailHint: string;
  emailInvalid: string;
  emailTooLong: string;
  enter: string;
  language: string;
  event: string;
  seatMap: string;
  stage: string;
  free: string;
  held: string;
  booked: string;
  mine: string;
  hold: string;
  selected: string;
  confirm: string;
  cancel: string;
  expiresIn: string;
  waitlist: string;
  waitlistSection: string;
  waitlistCount: string;
  yourPosition: string;
  waitlistOffer: string;
  bookings: string;
  changeEmail: string;
  errors: ErrorMessages;
  retryAfter: string;
  loading: string;
};

function buildMessages(): Record<Locale, Messages> {
  const event = publicEnv.eventName;
  const holdMins = publicEnv.holdDurationMinutes;
  const idMax = publicEnv.userIdMax;

  return {
    en: {
      brand: 'Shlenpower',
      brandLine: 'Seat Booking',
      tagline: `Pick your seats for ${event}. Hold them for ${holdMins} minutes, then make them yours.`,
      yourEmail: 'Email',
      emailHint: `Used to identify your holds and bookings (max ${idMax} characters).`,
      emailInvalid: 'Enter a valid email address.',
      emailTooLong: `Email must be ${idMax} characters or fewer.`,
      enter: 'Enter the hall',
      language: 'Language',
      event: 'Event',
      seatMap: 'Seat map',
      stage: 'Stage',
      free: 'Free',
      held: 'Held',
      booked: 'Booked',
      mine: 'Mine',
      hold: 'Hold seats',
      selected: 'selected',
      confirm: 'Confirm booking',
      cancel: 'Cancel hold',
      expiresIn: 'Hold expires in',
      waitlist: 'Join waitlist',
      waitlistSection: 'Section',
      waitlistCount: 'Seats needed',
      yourPosition: 'Your position',
      waitlistOffer: 'Waitlist offer — seats are held for you',
      bookings: 'Your bookings',
      changeEmail: 'Change email',
      errors: {
        INVALID_REQUEST: 'Invalid request.',
        SEAT_UNAVAILABLE: 'Those seats are no longer available.',
        ACTIVE_HOLD_EXISTS: 'You already have an active hold.',
        IDEMPOTENCY_KEY_REUSED: 'This request was already processed differently.',
        RATE_LIMITED: 'Too many attempts. Please wait before trying again.',
        HOLD_NOT_FOUND: 'Hold not found.',
        HOLD_EXPIRED: 'Your hold has expired.',
        HOLD_NOT_ACTIVE: 'This hold is no longer active.',
        ALREADY_ON_WAITLIST: 'You are already on the waitlist for this section.',
      },
      retryAfter: 'Try again in {seconds} seconds.',
      loading: 'Loading…',
    },
    ar: {
      brand: 'Shlenpower',
      brandLine: 'حجز المقاعد',
      tagline: `اختر مقاعدك لـ ${event} واحجزها مؤقتاً لـ ${holdMins} دقائق ثم أكّد الحجز.`,
      yourEmail: 'البريد الإلكتروني',
      emailHint: `يُستخدم للتعرف على حجوزاتك (بحد أقصى ${idMax} حرفاً).`,
      emailInvalid: 'أدخل بريداً إلكترونياً صالحاً.',
      emailTooLong: `يجب ألا يتجاوز البريد ${idMax} حرفاً.`,
      enter: 'ادخل القاعة',
      language: 'اللغة',
      event: 'الفعالية',
      seatMap: 'خريطة المقاعد',
      stage: 'المسرح',
      free: 'متاح',
      held: 'محجوز مؤقتاً',
      booked: 'محجوز',
      mine: 'محجوز لي',
      hold: 'حجز مؤقت',
      selected: 'محدد',
      confirm: 'تأكيد الحجز',
      cancel: 'إلغاء الحجز المؤقت',
      expiresIn: 'ينتهي الحجز خلال',
      waitlist: 'انضم لقائمة الانتظار',
      waitlistSection: 'القسم',
      waitlistCount: 'عدد المقاعد',
      yourPosition: 'ترتيبك',
      waitlistOffer: 'عرض من قائمة الانتظار — المقاعد محجوزة لك',
      bookings: 'حجوزاتك',
      changeEmail: 'تغيير البريد',
      errors: {
        INVALID_REQUEST: 'طلب غير صالح.',
        SEAT_UNAVAILABLE: 'المقاعد لم تعد متاحة.',
        ACTIVE_HOLD_EXISTS: 'لديك حجز مؤقت نشط بالفعل.',
        IDEMPOTENCY_KEY_REUSED: 'تمت معالجة هذا الطلب مسبقاً بشكل مختلف.',
        RATE_LIMITED: 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.',
        HOLD_NOT_FOUND: 'لم يُعثر على الحجز المؤقت.',
        HOLD_EXPIRED: 'انتهت صلاحية الحجز المؤقت.',
        HOLD_NOT_ACTIVE: 'الحجز المؤقت غير نشط.',
        ALREADY_ON_WAITLIST: 'أنت على قائمة الانتظار لهذا القسم بالفعل.',
      },
      retryAfter: 'أعد المحاولة خلال {seconds} ثانية.',
      loading: 'جاري التحميل…',
    },
  };
}

export const messages: Record<Locale, Messages> = buildMessages();

/** Assignment X-User-Id max length (from env). */
export const USER_ID_MAX = publicEnv.userIdMax;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateEmail(raw: string): 'ok' | 'invalid' | 'too_long' {
  const email = normalizeEmail(raw);
  if (!email || !EMAIL_RE.test(email)) {
    return 'invalid';
  }
  if (email.length > USER_ID_MAX) {
    return 'too_long';
  }
  return 'ok';
}
