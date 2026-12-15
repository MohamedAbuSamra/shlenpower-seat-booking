export type Locale = 'en' | 'ar';

type ErrorMessages = {
  INVALID_REQUEST: string;
  SEAT_UNAVAILABLE: string;
  ACTIVE_HOLD_EXISTS: string;
  IDEMPOTENCY_KEY_REUSED: string;
  RATE_LIMITED: string;
  HOLD_NOT_FOUND: string;
  HOLD_EXPIRED: string;
  HOLD_NOT_ACTIVE: string;
  ALREADY_ON_WAITLIST: string;
};

export type Messages = {
  title: string;
  yourName: string;
  language: string;
  event: string;
  seatMap: string;
  free: string;
  held: string;
  booked: string;
  mine: string;
  hold: string;
  confirm: string;
  cancel: string;
  expiresIn: string;
  waitlist: string;
  waitlistSection: string;
  waitlistCount: string;
  yourPosition: string;
  waitlistOffer: string;
  bookings: string;
  errors: ErrorMessages;
  retryAfter: string;
  loading: string;
};

export const messages: Record<Locale, Messages> = {
  en: {
    title: 'Event seat booking',
    yourName: 'Your name',
    language: 'Language',
    event: 'Event',
    seatMap: 'Seat map',
    free: 'Free',
    held: 'Held',
    booked: 'Booked',
    mine: 'Mine',
    hold: 'Hold selected',
    confirm: 'Confirm booking',
    cancel: 'Cancel hold',
    expiresIn: 'Expires in',
    waitlist: 'Join waitlist',
    waitlistSection: 'Section',
    waitlistCount: 'Seats needed',
    yourPosition: 'Your position',
    waitlistOffer: 'You have a waitlist offer!',
    bookings: 'Your bookings',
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
    title: 'حجز مقاعد الفعالية',
    yourName: 'اسمك',
    language: 'اللغة',
    event: 'الفعالية',
    seatMap: 'خريطة المقاعد',
    free: 'متاح',
    held: 'محجوز مؤقتاً',
    booked: 'محجوز',
    mine: 'محجوز لي',
    hold: 'حجز مؤقت',
    confirm: 'تأكيد الحجز',
    cancel: 'إلغاء الحجز المؤقت',
    expiresIn: 'ينتهي خلال',
    waitlist: 'انضم لقائمة الانتظار',
    waitlistSection: 'القسم',
    waitlistCount: 'عدد المقاعد',
    yourPosition: 'ترتيبك',
    waitlistOffer: 'لديك عرض من قائمة الانتظار!',
    bookings: 'حجوزاتك',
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