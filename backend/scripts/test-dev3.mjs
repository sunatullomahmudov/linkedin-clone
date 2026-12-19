import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";

const { io } = createRequire(new URL("../../frontend/package.json", import.meta.url))("socket.io-client");
const serverFile = fileURLToPath(new URL("../src/server.js", import.meta.url));
const temp = await mkdtemp(join(tmpdir(), "dev3-integration-"));
const portProbe = createServer();
await new Promise((resolve, reject) => portProbe.listen(0, "127.0.0.1", resolve).once("error", reject));
const port = portProbe.address().port;
await new Promise(resolve => portProbe.close(resolve));
const base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, [serverFile], {
  cwd: temp, env: { ...process.env, JWT_SECRET: randomBytes(32).toString("hex"), PORT: String(port), NODE_ENV: "test" },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", chunk => { logs += chunk.toString(); });
const sockets = [];
const password = "Dev3IntegrationTest!";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function api(path, { token, method = "GET", body, status = 200, raw = false } = {}) {
  const headers = token ? { Authorization: "Bearer " + token } : {};
  if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const res = await fetch(base + path, { method, headers, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
  assert.equal(res.status, status, method + " " + path + " returned " + res.status);
  if (raw) return res;
  return res.status === 204 ? undefined : res.json();
}
async function register(email, role) {
  const session = await api("/api/auth/register", { method: "POST", status: 201, body: { firstName: "Test", lastName: role, email, password, role } });
  assert.equal(session.user.role, role);
  assert.equal("passwordHash" in session.user, false);
  return session;
}
function event(socket, name, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { socket.off(name, handler); reject(Error("Timeout: " + name)); }, 5000);
    function handler(value) { if (!predicate(value)) return; clearTimeout(timeout); socket.off(name, handler); resolve(value); }
    socket.on(name, handler);
  });
}
async function connect(token, accepted = true) {
  const socket = io(base, { auth: token ? { token } : {}, autoConnect: false, reconnection: false, transports: ["websocket"] });
  sockets.push(socket);
  const ready = event(socket, accepted ? "connect" : "connect_error");
  socket.connect();
  await ready;
  return socket;
}
async function ack(socket, name, payload, ok = true) {
  const result = await socket.timeout(5000).emitWithAck(name, payload);
  assert.equal(result.ok, ok, name);
  return result.data;
}
function pdf(text, type = "application/pdf") {
  const form = new FormData();
  form.append("file", new Blob([text], { type }), "resume.pdf");
  return form;
}
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(base + "/api/health")).ok) { ready = true; break; } } catch {}
    if (server.exitCode !== null) break;
    await sleep(100);
  }
  assert.ok(ready, "Isolated Express failed to start");
  const recruiter = await register("recruiter@example.invalid", "recruiter");
  const applicant = await register("applicant@example.invalid", "user");
  const outsider = await register("outsider@example.invalid", "recruiter");
  const user = applicant.token, owner = recruiter.token, other = outsider.token;
  assert.ok((await api("/api/auth/login", { method: "POST", body: { email: applicant.user.email, password } })).token);
  await api("/api/jobs", { status: 401 });
  await connect(undefined, false);
  await connect("invalid", false);
  const rSocket = await connect(owner), uSocket = await connect(user);

  const companyBody = { name: "Test Studio", industry: "Technology", location: "Dushanbe", about: "Integration fixture" };
  await api("/api/companies", { token: user, method: "POST", body: companyBody, status: 403 });
  const company = await api("/api/companies", { token: owner, method: "POST", body: companyBody, status: 201 });
  await api("/api/companies/" + company.id, { token: other, method: "PUT", body: companyBody, status: 403 });
  await api("/api/companies/" + company.id, { token: owner, method: "PUT", body: { ...companyBody, name: "Test Studio Updated" } });
  assert.equal((await api("/api/companies/" + company.id, { token: user })).name, "Test Studio Updated");
  assert.equal((await api("/api/follow/company/" + company.id, { token: user, method: "POST" })).following, true);
  assert.equal((await api("/api/companies/" + company.id, { token: user })).isFollowing, true);
  assert.equal((await api("/api/follow/company/" + company.id, { token: user, method: "POST" })).following, false);

  const jobBody = { companyId: company.id, title: "Frontend Developer", location: "Dushanbe", type: "remote", level: "junior", description: "Build web apps", requirements: ["React"] };
  await api("/api/jobs", { token: user, method: "POST", body: jobBody, status: 403 });
  await api("/api/jobs", { token: other, method: "POST", body: jobBody, status: 403 });
  const job = await api("/api/jobs", { token: owner, method: "POST", body: jobBody, status: 201 });
  const jobPath = "/api/jobs/" + job.id;
  await api(jobPath, { token: other, method: "PUT", body: jobBody, status: 403 });
  await api(jobPath, { token: owner, method: "PUT", body: { ...jobBody, title: "Frontend Engineer" } });
  const secondCompany = await api("/api/companies", { token: owner, method: "POST", body: {...companyBody, name: "Second Studio"}, status: 201 });
  const foreignCompany = await api("/api/companies", { token: other, method: "POST", body: {...companyBody, name: "Other Studio"}, status: 201 });
  await api(jobPath, { token: owner, method: "PUT", body: { companyId: foreignCompany.id }, status: 403 });
  assert.equal((await api(jobPath, { token: owner, method: "PUT", body: { companyId: secondCompany.id } })).companyId, secondCompany.id);
  assert.equal((await api("/api/jobs?q=frontend&type=remote&level=junior&location=Dushanbe", { token: user })).length, 1);
  assert.equal((await api("/api/jobs?q=nonexistent", { token: user })).length, 0);
  assert.equal((await api(jobPath + "/save", { token: user, method: "POST" })).isSaved, true);
  assert.equal((await api("/api/jobs/saved", { token: user })).length, 1);
  assert.equal((await api(jobPath + "/save", { token: user, method: "POST" })).isSaved, false);
  assert.equal((await api("/api/jobs/saved", { token: user })).length, 0);
  console.log("PASS: Auth, JWT rejection, company CRUD/follow, job role/ownership, filters and save");

  await api("/api/upload/cv", { token: user, method: "POST", body: pdf("Not a PDF"), status: 400 });
  await api("/api/upload/cv", { token: user, method: "POST", body: pdf("%PDF-" + "x".repeat(5 * 1024 * 1024)), status: 400 });
  const cv = await api("/api/upload/cv", { token: user, method: "POST", body: pdf("%PDF-1.4\n%%EOF"), status: 201 });
  const applicationNotice = event(rSocket, "notification:new", n => n.type === "application");
  const body = { coverLetter: "I am interested in the role.", cvUrl: cv.url };
  const application = await api(jobPath + "/apply", { token: user, method: "POST", body, status: 201 });
  assert.equal((await applicationNotice).entityId, job.id);
  await api(jobPath + "/apply", { token: user, method: "POST", body, status: 409 });
  await api(jobPath + "/applications", { token: other, status: 403 });
  assert.equal((await api(jobPath + "/applications", { token: owner })).length, 1);
  await api(cv.url, { status: 401 });
  await api(cv.url, { token: other, status: 403 });
  assert.match((await api(cv.url, { token: owner, raw: true })).headers.get("content-type"), /application\/pdf/);
  assert.match(await (await api(cv.url, { token: user, raw: true })).text(), /^%PDF-/);
  const statusNotice = event(uSocket, "notification:new", n => n.type === "application_status");
  const statusPath = "/api/applications/" + application.id + "/status";
  await api(statusPath, { token: other, method: "PUT", body: { status: "interview" }, status: 403 });
  await api(statusPath, { token: owner, method: "PUT", body: { status: "interview" } });
  assert.equal((await statusNotice).entityId, job.id);
  assert.equal((await api("/api/applications/me", { token: user }))[0].status, "interview");
  assert.ok((await api("/api/notifications", { token: owner })).items.some(n => n.type === "application"));
  assert.ok((await api("/api/notifications", { token: user })).items.some(n => n.type === "application_status"));
  await api(statusPath, { token: owner, method: "PUT", body: { status: "interview" } });
  assert.equal((await api("/api/notifications", { token: user })).items.filter(n => n.type === "application_status").length, 1);
  await api(jobPath, { token: owner, method: "DELETE" });
  assert.equal((await api("/api/jobs", { token: user })).length, 0);
  console.log("PASS: PDF validation, CV authorization, duplicate apply, status, realtime notifications and close");

  const to = recruiter.user.id, from = applicant.user.id;
  await ack(uSocket, "message:send", { to, text: "Blocked" }, false);
  await api("/api/conversations/" + to + "/messages", { token: user, status: 403 });
  const connection = await api("/api/connections/" + to, { token: user, method: "POST", status: 201 });
  await api("/api/connections/" + connection.id + "/accept", { token: owner, method: "PUT" });
  const started = event(rSocket, "typing:start", e => e.from === from);
  await ack(uSocket, "typing:start", { to }); await started;
  const stopped = event(rSocket, "typing:stop", e => e.from === from);
  await ack(uSocket, "typing:stop", { to }); await stopped;
  const incoming = event(rSocket, "message:new");
  const sent = await ack(uSocket, "message:send", { to, senderId: outsider.user.id, text: "Live message" });
  assert.equal((await incoming).id, sent.id);
  assert.equal(sent.senderId, from);
  assert.equal((await api("/api/conversations", { token: owner }))[0].unread, 1);
  const receipt = event(uSocket, "message:read", e => e.readerId === to);
  await ack(rSocket, "message:read", { conversationWith: from }); await receipt;
  assert.equal((await api("/api/conversations", { token: owner }))[0].unread, 0);
  const offline = event(uSocket, "user:offline", e => e.userId === to);
  rSocket.disconnect(); await offline;
  const online = event(uSocket, "user:online", e => e.userId === to);
  await connect(owner); await online;
  const history = await api("/api/conversations/" + from + "/messages", { token: owner });
  assert.equal(history[0].text, "Live message"); assert.equal(history[0].read, true);
  console.log("PASS: accepted connection only, sender from JWT, typing, live delivery, read/unread, reconnect and persisted history");
  // Photo messages and sender-only deletion.
  const receiver=sockets.at(-1);
  await ack(receiver,"message:edit",{id:sent.id,text:"Someone else's message"},false);
  await ack(uSocket,"message:edit",{id:sent.id,text:""},false);
  await ack(uSocket,"message:edit",{id:sent.id,text:"x".repeat(4001)},false);
  const receivedEdit=event(receiver,"message:edited",m=>m.id===sent.id);
  const edited=await ack(uSocket,"message:edit",{id:sent.id,text:"  Updated text  ",senderId:outsider.user.id});
  assert.equal(edited.text,"Updated text");
  assert.equal(edited.senderId,from);
  assert.equal(edited.createdAt,sent.createdAt);
  assert.equal(edited.read,true);
  assert.ok(edited.editedAt);
  assert.equal((await receivedEdit).text,"Updated text");
  assert.equal((await api("/api/conversations/"+from+"/messages",{token:owner}))[0].text,"Updated text");
  assert.equal((await api("/api/conversations",{token:owner}))[0].lastMessage.text,"Updated text");
  console.log("PASS: sender-only message editing, validation, live updates and persistence");
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII=","base64");
  await ack(uSocket,"message:send",{to,text:"",image:Buffer.from("invalid")},false);
  await ack(uSocket,"message:send",{to,text:"",image:Buffer.concat([png,Buffer.alloc(2*1024*1024)])},false);
  await ack(uSocket,"message:send",{to:outsider.user.id,text:"",image:png},false);
  const photoEvent=event(receiver,"message:new",m=>Boolean(m.imageFile));
  const photo=await ack(uSocket,"message:send",{to,text:"",image:png});
  assert.equal((await photoEvent).id,photo.id);
  const photoEdit=event(receiver,"message:edited",m=>m.id===photo.id);
  const caption=await ack(uSocket,"message:edit",{id:photo.id,text:"Photo caption"});
  assert.equal(caption.imageFile,photo.imageFile);
  assert.equal((await photoEdit).text,"Photo caption");
  await ack(uSocket,"message:edit",{id:photo.id,text:""});
  const imagePath="/api/conversations/images/"+photo.id;
  await api(imagePath,{status:401});
  await api(imagePath,{token:other,status:404});
  for(const token of [owner,user]){
    const response=await api(imagePath,{token,raw:true});
    assert.match(response.headers.get("content-type"),/image\/png/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),png);
  }
  await ack(receiver,"message:delete",{id:photo.id},false);
  const deleted=event(receiver,"message:deleted",m=>m.id===photo.id);
  await ack(uSocket,"message:delete",{id:photo.id});
  await deleted;
  await api(imagePath,{token:owner,status:404});
  assert.equal((await api("/api/conversations/"+from+"/messages",{token:owner})).some(m=>m.id===photo.id),false);
  await ack(uSocket,"message:delete",{id:sent.id});
  assert.equal((await api("/api/conversations/"+from+"/messages",{token:owner})).length,0);
  assert.equal((await api("/api/conversations",{token:owner}))[0].unread,0);
  console.log("PASS: private photo delivery, validation, authorization and realtime deletion");
  // One successful login was already attempted above; four additional attempts are allowed.
  for(let i=0;i<4;i++) await api("/api/auth/login",{method:"POST",body:{email:applicant.user.email,password:"wrong"},status:401});
  const limited=await api("/api/auth/login",{method:"POST",body:{email:applicant.user.email,password},status:429,raw:true});
  assert.ok(Number(limited.headers.get("retry-after"))>0);
  console.log("PASS: 5 login attempts per IP per minute, then HTTP 429 and Retry-After");
  console.log("All Dev 3 integration checks passed.");
} catch (error) {
  console.error(error);
  if (logs) console.error(logs);
  process.exitCode = 1;
} finally {
  sockets.forEach(s => s.disconnect());
  if (server.exitCode === null) {
    const stopped = once(server, "exit"); server.kill(); await stopped;
  }
  await rm(temp, { recursive: true, force: true });
}
