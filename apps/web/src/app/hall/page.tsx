'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ErrorText } from '@/components/atoms/ErrorText';
import { BookingSidebar } from '@/components/organisms/BookingSidebar';
import { EventHeader } from '@/components/organisms/EventHeader';
import { SeatMap } from '@/components/organisms/SeatMap';
import { SelectionDock } from '@/components/organisms/SelectionDock';
import { HallTemplate } from '@/components/templates/HallTemplate';
import { useHallBooking } from '@/hooks/useHallBooking';
import { useLocale } from '@/hooks/useLocale';
import { useSessionEmail } from '@/hooks/useSessionEmail';

export default function HallPage() {
  const router = useRouter();
  const { locale, setLocale, t, dir, ready: localeReady } = useLocale();
  const { email, ready: sessionReady, leave } = useSessionEmail();
  const booking = useHallBooking(email ?? '', t);

  useEffect(() => {
    if (sessionReady && !email) {
      router.replace('/gate');
    }
  }, [sessionReady, email, router]);

  if (!localeReady || !sessionReady || !email) {
    return null;
  }

  return (
    <HallTemplate
      dir={dir}
      header={
        <EventHeader
          locale={locale}
          t={t}
          email={email}
          eventName={booking.event?.name ?? null}
          startsAt={booking.event?.startsAt ?? null}
          timezone={booking.event?.timezone ?? null}
          onLocaleChange={setLocale}
          onChangeEmail={() => {
            leave();
            booking.clearSelection();
            router.push('/gate');
          }}
        />
      }
      error={booking.error ? <ErrorText>{booking.error}</ErrorText> : null}
      map={
        <SeatMap
          t={t}
          sections={booking.sections}
          selected={booking.selected}
          holdActive={Boolean(booking.me?.activeHold)}
          onToggle={booking.toggleSeat}
        />
      }
      sidebar={
        <BookingSidebar
          t={t}
          me={booking.me}
          sections={booking.sectionOptions}
          waitSection={booking.waitSection}
          waitCount={booking.waitCount}
          countdown={booking.countdown}
          busy={booking.busy}
          onWaitSection={booking.setWaitSection}
          onWaitCount={booking.setWaitCount}
          onConfirm={() => void booking.onConfirm()}
          onCancelHold={() => void booking.onCancelHold()}
          onJoinWaitlist={() => void booking.onJoinWaitlist()}
        />
      }
      dock={
        <SelectionDock
          t={t}
          selected={booking.selected}
          open={booking.selected.length > 0 && !booking.me?.activeHold}
          busy={booking.busy}
          onHold={() => void booking.onHold()}
        />
      }
    />
  );
}
