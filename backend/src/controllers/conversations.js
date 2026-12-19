import { conversations, history, messageImage } from "../services/conversations.js";
import { getSocketServer } from "../socket.js";
export async function list(req,res) {
  const rows=await conversations(req.user.id);
  res.json(rows.map(row=>({...row,online: Boolean(getSocketServer()?.sockets.adapter.rooms.get(row.user.id)?.size)})));
}
export async function messages(req,res) { res.json(await history(req.user.id,req.params.userId)); }

export async function image(req,res) {
  const path=await messageImage(req.user.id,req.params.id);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.sendFile(path);
}
