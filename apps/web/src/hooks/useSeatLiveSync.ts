'use client';

import { useEffect, useRef, useState } from 'react';
import {
  SEATS_CHANGED_EVENT,
  SEATS_JOIN_EVENT,
  type SeatsChangedEvent,
} from '@shlenpower/contracts';
import { getSeatSocket } from '@/lib/socket';

/**
 * Join the event room and call `onChange` whenever seats are held / booked / cancelled.
 * Returns whether the socket is currently connected (for slower poll fallback).
 */
export function useSeatLiveSync(
  eventId: string | null | undefined,
  onChange: (payload: SeatsChangedEvent) => void,
): boolean {
  const [connected, setConnected] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!eventId) {
      setConnected(false);
      return;
    }

    const socket = getSeatSocket();

    const join = () => {
      socket.emit(SEATS_JOIN_EVENT, { eventId });
    };

    const onConnect = () => {
      setConnected(true);
      join();
    };
    const onDisconnect = () => setConnected(false);
    const onSeatsChanged = (payload: SeatsChangedEvent) => {
      if (payload?.eventId === eventId) {
        onChangeRef.current(payload);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(SEATS_CHANGED_EVENT, onSeatsChanged);

    if (socket.connected) {
      onConnect();
    } else {
      socket.connect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(SEATS_CHANGED_EVENT, onSeatsChanged);
    };
  }, [eventId]);

  return connected;
}
