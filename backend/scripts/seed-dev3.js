import { registerUser } from "../src/services/auth.js";
import { createCompany, createJob } from "../src/services/career.js";
import { randomUUID } from "node:crypto";
import { readData, updateData } from "../src/utils/db.js";
import { installDemoPhoto } from "./demo-media.js";

if (process.env.NODE_ENV === "production") throw new Error("Demo seed is not permitted in production.");
const password = process.env.DEMO_PASSWORD || "LocalDemo2026!";
const people = [
  ["demo.recruiter1","Nadia","Karim","recruiter","nadia"],
  ["demo.recruiter2","Samir","Lewis","recruiter","samir"],
  ["demo.user1","Maya","Chen","user","maya"],
  ["demo.user2","Adam","Rahim","user","adam"],
  ["demo.user3","Lina","Park","user","lina"],
  ["demo.user4","Omar","Lee","user","omar"],
  ["demo.user5","Sara","Khan","user","sara"],
  ["demo.user6","Daniel","Rivera","user","daniel"],
];
const accounts = [];
const avatars = new Map();
for (const [index, [name,firstName,lastName,role,portrait]] of people.entries()) {
  const email = name + "@example.invalid";
  let user = (await readData("users.json")).find(x => x.email === email);
  if (!user) user = (await registerUser({firstName,lastName,email,role,password})).user;
  if (user.role !== role) throw new Error("A demo email is already used with a different role.");
  accounts.push(user);
  avatars.set(user.id, await installDemoPhoto(portrait, index + 1));
}
await updateData("users.json", (users) => {
  for (const user of users) {
    const avatarUrl = avatars.get(user.id);
    if (avatarUrl && !user.avatarUrl) user.avatarUrl = avatarUrl;
  }
});
const companySpecs = [
  ["Nexus Demo Studio","Software development","Dushanbe","11-50 employees","Builds accessible tools for professional teams.",0],
  ["Vertex Demo Labs","Technology","Dushanbe","51-200 employees","Develops reliable web services and developer platforms.",1],
  ["Orbit Demo Design","Design services","Remote","11-50 employees","Creates thoughtful digital product experiences.",0],
];
const companies = [];
for (const [name,industry,location,size,about,owner] of companySpecs) {
  const user = accounts[owner];
  let company = (await readData("companies.json")).find(x => x.name === name && x.ownerId === user.id);
  if (!company) company = await createCompany(user,{name,industry,location,size,about});
  companies.push(company);
}
const roles = [
  [0,"Frontend Developer","remote","junior",["React","Next.js","CSS"]],
  [0,"Backend Developer","office","middle",["Node.js","Express","REST APIs"]],
  [0,"QA Engineer","hybrid","junior",["Testing","JavaScript"]],
  [0,"Full Stack Developer","hybrid","senior",["TypeScript","React","Node.js"]],
  [1,"API Engineer","remote","middle",["Express","Socket.IO","HTTP"]],
  [1,"Platform Engineer","office","senior",["Linux","CI/CD"]],
  [1,"Junior JavaScript Developer","office","junior",["JavaScript","Git"]],
  [2,"UI Designer","remote","junior",["Figma","Design systems"]],
  [2,"Product Designer","hybrid","middle",["Prototyping","Accessibility"]],
  [2,"Design Engineer","remote","senior",["React","Tailwind CSS"]],
];
for (const [i,title,type,level,requirements] of roles) {
  const company = companies[i];
  if ((await readData("jobs.json")).some(x => x.companyId === company.id && x.title === title)) continue;
  await createJob({id:company.ownerId},{companyId:company.id,title,type,level,location:company.location,description:`Join ${company.name} to build a better product. Collaborate with the team and deliver reliable, accessible work.`,requirements});
}
await updateData("connections.json", rows => {
  for (const [a,b] of [[2,3],[2,0],[3,1]]) {
    const senderId=accounts[a].id,receiverId=accounts[b].id;
    if (rows.some(r=>(r.senderId===senderId&&r.receiverId===receiverId)||(r.senderId===receiverId&&r.receiverId===senderId))) continue;
    rows.push({id:randomUUID(),senderId,receiverId,status:"accepted",createdAt:new Date().toISOString()});
  }
});
console.log("Dev 3 demo seed ready: 8 accounts, 3 companies, 10 jobs and 3 connections (existing records preserved).");
