import { io } from 'socket.io-client';
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
export function connectSocket(eventId) {
  return io(API_BASE, { query: { eventId } });
}
