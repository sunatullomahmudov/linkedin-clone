import { randomUUID } from "node:crypto";
import { readData, updateData } from "../utils/db.js";
const error = (status,message) => Object.assign(new Error(message),{status});
export async function peers(userId) {
  return (await readData("connections.json")).filter(c => c.status === "accepted" && (c.senderId === userId || c.receiverId === userId)).map(c => c.senderId === userId ? c.receiverId : c.senderId);
}
export async function checkConnection(from,to) {
  if (typeof to !== "string" || to === from || !(await peers(from)).includes(to)) throw error(403,"You can message accepted connections only.");
}
const between = (m,a,b) => (m.senderId===a && m.receiverId===b)||(m.senderId===b && m.receiverId===a);
export async function conversations(userId) {
  const [ids,users,messages] = await Promise.all([peers(userId),readData("users.json"),readData("messages.json")]);
  return users.filter(u=>ids.includes(u.id)).map(u=>{
    const history=messages.filter(m=>between(m,userId,u.id));
    return { user:{id:u.id,firstName:u.firstName,lastName:u.lastName,headline:u.headline,avatarUrl:u.avatarUrl}, lastMessage:history.at(-1) ?? null, unread:history.filter(m=>m.receiverId===userId&&!m.read).length };
  }).sort((a,b)=>(b.lastMessage?.createdAt??"").localeCompare(a.lastMessage?.createdAt??""));
}
export async function history(userId,to) {
  await checkConnection(userId,to);
  return (await readData("messages.json")).filter(m=>between(m,userId,to));
}
export async function sendMessage(from,to,text) {
  await checkConnection(from,to);
  if (typeof text!=="string" || !text.trim() || text.length>4000) throw error(400,"Enter a message up to 4000 characters.");
  const message={id:randomUUID(),senderId:from,receiverId:to,text:text.trim(),read:false,createdAt:new Date().toISOString()};
  return updateData("messages.json",rows=>{rows.push(message);return message;});
}
export async function markRead(userId,from) {
  await checkConnection(userId,from);
  return updateData("messages.json",rows=>{let count=0;for(const m of rows){if(m.senderId===from&&m.receiverId===userId&&!m.read){m.read=true;count++;}}return count;});
}
