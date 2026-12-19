import { randomUUID } from "node:crypto";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { readData, updateData } from "../utils/db.js";

const error = (status,message) => Object.assign(new Error(message),{status});
const imageDirectory = resolve("uploads", "chat");
const imageLimit = 2 * 1024 * 1024;

function imageExtension(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length > imageLimit) return "";
  if (buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return "png";
  if (buffer.subarray(0,3).equals(Buffer.from([255,216,255]))) return "jpg";
  if (buffer.toString("ascii",0,4) === "RIFF" && buffer.toString("ascii",8,12) === "WEBP") return "webp";
  return "";
}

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
export async function sendMessage(from,to,text="",image) {
  await checkConnection(from,to);
  if (typeof text!=="string" || text.length>4000 || (!text.trim() && image==null)) throw error(400,"Enter a message up to 4000 characters.");
  const message={id:randomUUID(),senderId:from,receiverId:to,text:text.trim(),read:false,createdAt:new Date().toISOString()};
  let file;
  if (image!=null) {
    const extension=imageExtension(image);
    if (!extension) throw error(400,"Choose a JPG, PNG or WebP image up to 2 MB.");
    message.imageFile=message.id+"."+extension;
    file=resolve(imageDirectory,message.imageFile);
    await mkdir(imageDirectory,{recursive:true});
    await writeFile(file,image,{flag:"wx"});
  }
  try {
    return await updateData("messages.json",rows=>{rows.push(message);return message;});
  } catch (err) {
    if (file) await rm(file,{force:true}).catch(console.error);
    throw err;
  }
}
export async function messageImage(userId,id) {
  const message=(await readData("messages.json")).find(m=>m.id===id && m.imageFile);
  if (!message || ![message.senderId,message.receiverId].includes(userId)) throw error(404,"Message image not found.");
  await checkConnection(userId,message.senderId===userId?message.receiverId:message.senderId);
  return resolve(imageDirectory,message.imageFile);
}
export async function editMessage(userId,id,text) {
  if (typeof text!=="string" || text.length>4000) throw error(400,"Enter a message up to 4000 characters.");
  const original=(await readData("messages.json")).find(m=>m.id===id && m.senderId===userId);
  if (!original) throw error(404,"Message not found.");
  await checkConnection(userId,original.receiverId);
  return updateData("messages.json",rows=>{
    const message=rows.find(m=>m.id===id && m.senderId===userId);
    if(!message) throw error(404,"Message not found.");
    if(!text.trim() && !message.imageFile) throw error(400,"Enter a message up to 4000 characters.");
    if(message.text!==text.trim()){
      message.text=text.trim();
      message.editedAt=new Date().toISOString();
    }
    return message;
  });
}
export async function deleteMessage(userId,id) {
  const message=await updateData("messages.json",rows=>{
    const index=rows.findIndex(m=>m.id===id && m.senderId===userId);
    if(index<0) throw error(404,"Message not found.");
    return rows.splice(index,1)[0];
  });
  if(message.imageFile) await rm(resolve(imageDirectory,message.imageFile),{force:true}).catch(console.error);
  return message;
}
export async function markRead(userId,from) {
  await checkConnection(userId,from);
  return updateData("messages.json",rows=>{let count=0;for(const m of rows){if(m.senderId===from&&m.receiverId===userId&&!m.read){m.read=true;count++;}}return count;});
}
