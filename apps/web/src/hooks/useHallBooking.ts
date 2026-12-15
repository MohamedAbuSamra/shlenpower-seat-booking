'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ErrorCode, EventInfo, Hold, Me, Seat } from '@shlenpower/contracts';
import { apiFetch } from '@/lib/api';
import { publicEnv } from '@/lib/env';
import type { Messages } from '@/lib/i18n';
import { groupSeatsBySection } from '@/lib/seats';
import { DEFAULT_SECTIONS } from '@/lib/session';
import { formatCountdown } from '@/lib/time';

export function useHallBooking(email: string, t: Messages) {
  const [event, setEvent] = useState<EventInfo | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [waitSection, setWaitSection] = useState('A');
  const [waitCount, setWaitCount] = useState(2);
  const [countdown, setCountdown] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!email.trim()) {
      return;
    }
    const ev = await apiFetch<EventInfo>('/events/current', email);
    if (ev.data) {
      setEvent(ev.data);
      const seatRes = await apiFetch<Seat[]>(`/events/${ev.data.id}/seats`, email);
      if (seatRes.data) {
        setSeats(seatRes.data);
      }
    }
    const meRes = await apiFetch<Me>('/me', email);
    if (meRes.data) {
      setMe(meRes.data);
    }
  }, [email]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, publicEnv.pollIntervalMs);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    const hold = me?.activeHold;
    if (!hold) {
      setCountdown('');
      return;
    }
    const tick = () => setCountdown(formatCountdown(hold.expiresAt));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [me?.activeHold]);

  const sections = useMemo(() => groupSeatsBySection(seats), [seats]);

  const showError = (code: string, retryAfter?: number) => {
    const msg = t.errors[code as ErrorCode] ?? code;
    setError(retryAfter ? `${msg} ${t.retryAfter.replace('{seconds}', String(retryAfter))}` : msg);
  };

  const withBusy = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const toggleSeat = (seat: Seat) => {
    if (seat.status !== 'free' || me?.activeHold) {
      return;
    }
    if (selected.includes(seat.seatId)) {
      setSelected(selected.filter((s) => s !== seat.seatId));
      return;
    }
    if (selected.length >= publicEnv.maxSeatsPerHold) {
      return;
    }
    setSelected([...selected, seat.seatId]);
  };

  const onHold = () =>
    withBusy(async () => {
      if (!event || selected.length === 0) {
        return;
      }
      setError('');
      const res = await apiFetch<Hold>(`/events/${event.id}/holds`, email, {
        method: 'POST',
        body: JSON.stringify({ seatIds: selected }),
      });
      if (res.error) {
        showError(res.error.code, res.retryAfter);
        return;
      }
      setSelected([]);
      await refresh();
    });

  const onConfirm = () =>
    withBusy(async () => {
      if (!me?.activeHold) {
        return;
      }
      const res = await apiFetch(`/holds/${me.activeHold.holdId}/confirm`, email, {
        method: 'POST',
        body: '{}',
      });
      if (res.error) {
        showError(res.error.code, res.retryAfter);
        return;
      }
      await refresh();
    });

  const onCancelHold = () =>
    withBusy(async () => {
      if (!me?.activeHold) {
        return;
      }
      await apiFetch(`/holds/${me.activeHold.holdId}`, email, { method: 'DELETE' });
      await refresh();
    });

  const onJoinWaitlist = () =>
    withBusy(async () => {
      if (!event) {
        return;
      }
      setError('');
      const res = await apiFetch(`/events/${event.id}/waitlist`, email, {
        method: 'POST',
        body: JSON.stringify({ section: waitSection, count: waitCount }),
      });
      if (res.error) {
        showError(res.error.code, res.retryAfter);
        return;
      }
      await refresh();
    });

  return {
    event,
    me,
    sections,
    selected,
    error,
    waitSection,
    waitCount,
    countdown,
    busy,
    sectionOptions: event?.sections ?? DEFAULT_SECTIONS,
    setWaitSection,
    setWaitCount,
    clearSelection: () => setSelected([]),
    toggleSeat,
    onHold,
    onConfirm,
    onCancelHold,
    onJoinWaitlist,
  };
}
