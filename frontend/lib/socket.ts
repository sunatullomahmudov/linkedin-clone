"use client";

import { io } from "socket.io-client";
import { apiUrl } from "./api";

const socketUrl = apiUrl.replace(/\/api\/?$/, "");
export const socket = io(socketUrl, { autoConnect: false });

let currentToken: string | null = null;

export function connectSocket(token: string) {
  if (currentToken !== token) {
    socket.disconnect();
    currentToken = token;
    socket.auth = { token };
  }

  if (!socket.active) socket.connect();
  return socket;
}

export function disconnectSocket() {
  socket.disconnect();
  socket.auth = {};
  currentToken = null;
}
