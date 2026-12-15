import { io, type Socket } from 'socket.io-client';
import { publicEnv } from '@/lib/env';

let shared: Socket | null = null;

/** Shared Socket.IO client pointed at the API origin. */
export function getSeatSocket(): Socket {
  if (!shared) {
    shared = io(publicEnv.apiUrl, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
    });
  }
  return shared;
}
