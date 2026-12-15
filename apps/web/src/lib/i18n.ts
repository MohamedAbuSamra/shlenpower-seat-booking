import type { ErrorCode } from '@shlenpower/contracts';

export type Locale = 'en' | 'ar';

type ErrorMessages = Record<ErrorCode, string>;

export type Messages = {
  brand: string;
  brandLine: string;
  tagline: string;
  yourName: string;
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
  continueMap: string;
  changeName: string;
  errors: ErrorMessages;
  retryAfter: string;
  loading: string;
};

export const messages: Record<Locale, Messages> = {
  en: {
    brand: 'Shlenpower',
    brandLine: 'Seat Booking',
    tagline: 'Pick your seats for Summer Concert. Hold them for ten minutes, then make them yours.',
    yourName: 'Your name',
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
    continueMap: 'Open seat map',
    changeName: 'Change name',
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
    tagline: 'اختر مقاعدك لحفلة الصيف. احجزها مؤقتاً لعشر دقائق، ثم أكّد الحجز.',
    yourName: 'اسمك',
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
    continueMap: 'افتح خريطة المقاعد',
    changeName: 'تغيير الاسم',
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
