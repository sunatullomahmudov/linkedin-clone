import { Server } from "socket.io";
import { findSessionUser } from "./services/auth.js";

export function setupSocket(httpServer, allowedOrigins) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  });

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token) {
      return next(new Error("Unauthorized"));
    }

    try {
      socket.data.user = await findSessionUser(token);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    // Only the server chooses the room, using the verified JWT identity.
    socket.join(socket.data.user.id);
  });

  return io;
}
