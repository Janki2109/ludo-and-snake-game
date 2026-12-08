import { io, type Socket } from "socket.io-client";
import { API_BASE } from "./api";

let socket: Socket | null = null;

export function getSocket(token: string): Socket {
  if (socket && socket.connected) return socket;
  // Let socket.io negotiate (polling first, then upgrade to websocket) rather
  // than forcing websocket-only — some networks/proxies block a raw WS
  // handshake, and the polling fallback avoids a hard failure there.
  socket = io(API_BASE, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
