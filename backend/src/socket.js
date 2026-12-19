import { Server } from "socket.io";
import { findSessionUser } from "./services/auth.js";
import { checkConnection, deleteMessage, editMessage, markRead, peers, sendMessage } from "./services/conversations.js";

let socketServer;
export function getSocketServer() { return socketServer; }

export function setupSocket(httpServer, allowedOrigins) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins },
    maxHttpBufferSize: 3 * 1024 * 1024,
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  });
  socketServer = io;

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
    const userId=socket.data.user.id;
    const wasOffline=!io.sockets.adapter.rooms.get(userId)?.size;
    socket.join(userId);
    const broadcastPresence=async(event)=>{
      try { for(const id of await peers(userId)) io.to(id).emit(event,{userId}); } catch(error) { console.error("Presence update failed",error.message); }
    };
    if(wasOffline) void broadcastPresence("user:online");
    const handle=(event,fn)=>socket.on(event,async(payload,ack)=>{
      const reply=typeof ack==="function"?ack:()=>{};
      try {
        // Recheck JWT, including expiry, on every privileged event.
        await findSessionUser(socket.handshake.auth.token);
        reply({ok:true,data:await fn(payload??{})});
      } catch(error) { reply({ok:false,message:error.status && error.status<500 ? error.message : "Could not complete this action."}); }
    });
    handle("message:send",async({to,text,image})=>{
      const message=await sendMessage(userId,to,text,image);
      io.to(userId).to(to).emit("message:new",message);
      return message;
    });
    handle("message:edit",async({id,text})=>{
      const message=await editMessage(userId,id,text);
      io.to(userId).to(message.receiverId).emit("message:edited",message);
      return message;
    });
    handle("message:delete",async({id})=>{
      const message=await deleteMessage(userId,id);
      io.to(userId).to(message.receiverId).emit("message:deleted",message);
      return {id};
    });
    for(const event of ["typing:start","typing:stop"]) handle(event,async({to})=>{
      await checkConnection(userId,to); io.to(to).emit(event,{from:userId});
    });
    handle("message:read",async({conversationWith})=>{
      const count=await markRead(userId,conversationWith);
      io.to(userId).to(conversationWith).emit("message:read",{readerId:userId,conversationWith});
      return count;
    });
    socket.on("disconnect",()=>{
      if(!io.sockets.adapter.rooms.get(userId)?.size) void broadcastPresence("user:offline");
    });
  });

  return io;
}
