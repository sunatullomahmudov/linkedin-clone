import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const collection = JSON.parse(await readFile(new URL("./LinkedIn-Clone.postman_collection.json", import.meta.url), "utf8"));
const entries = collection.item.flatMap(folder => folder.item);
const items = new Map(entries.map(item => [item.name, item]));
assert.equal(items.size, entries.length, "Request names must be unique");
const vars = new Map(collection.variable.map(({key, value}) => [key,value]));
const checked = new Set();
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9sAAAAASUVORK5CYII=", "base64");
const pdf = Buffer.from("%PDF-1.4\n%%EOF");
const temp = await mkdtemp(join(tmpdir(), "linkedin-postman-test-"));
const probe = createServer();
await new Promise((resolve,reject) => probe.listen(0,"127.0.0.1",resolve).once("error",reject));
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
vars.set("baseUrl","http://127.0.0.1:"+port);
vars.set("userPassword","CollectionTest2026!");
vars.set("recruiterPassword","CollectionTest2026!");
const server = spawn(process.execPath, [fileURLToPath(new URL("../backend/src/server.js",import.meta.url))], {
  cwd:temp, env:{...process.env, PORT:String(port), JWT_SECRET:randomBytes(32).toString("hex"), NODE_ENV:"test"}, stdio:["ignore","pipe","pipe"],
});
let logs="";
for(const stream of [server.stdout,server.stderr])stream.on("data",data=>logs+=data);
const sockets=[];
const resolveVars=(text,local)=>text.replace(/{{([^}]+)}}/g,(_,key)=>{
  const value=local.get(key)??vars.get(key);
  assert.ok(value, "Missing variable: "+key);
  return String(value);
});

async function send(name){
  const item=items.get(name);
  assert.ok(item,"Unknown request: "+name);
  const local=new Map();
  const pm={
    variables:{set:(key,value)=>local.set(key,value)},
    collectionVariables:{set:(key,value)=>vars.set(key,value),get:key=>vars.get(key)},
    test:(_name,fn)=>fn(),
    expect:value=>({to:{eql:expected=>assert.deepEqual(value,expected)}}),
  };
  for(const ev of item.event.filter(e=>e.listen==="prerequest"))new Function("pm",ev.script.exec.join("\n"))(pm);
  const {request}=item;
  const auth=request.auth??collection.auth;
  const headers=Object.fromEntries(request.header.map(({key,value})=>[key,value]));
  if(auth.type==="bearer")headers.Authorization="Bearer "+resolveVars(auth.bearer.find(x=>x.key==="token").value,local);
  let body;
  if(request.body?.mode==="raw")body=resolveVars(request.body.raw,local);
  if(request.body?.mode==="formdata"){
    body=new FormData();
    for(const part of request.body.formdata){
      if(part.type==="file")body.append(part.key,new Blob([part.key==="file"?pdf:png],{type:part.key==="file"?"application/pdf":"image/png"}),part.key==="file"?"test.pdf":"test.png");
      else body.append(part.key,resolveVars(part.value,local));
    }
  }
  const response=await fetch(resolveVars(request.url,local),{method:request.method,headers,body});
  const responseBytes=Buffer.from(await response.arrayBuffer());
  pm.response={code:response.status,json:()=>JSON.parse(responseBytes.toString()),to:{have:{status:expected=>assert.equal(response.status,expected,name+": "+responseBytes.toString().slice(0,200))}}};
  for(const ev of item.event.filter(e=>e.listen==="test"))new Function("pm",ev.script.exec.join("\n"))(pm);
  checked.add(name);
}

async function request(path, user, body) {
  const response = await fetch(vars.get("baseUrl") + "/api" + path, {
    headers: { Authorization: "Bearer " + vars.get(user + "Token"), "Content-Type": "application/json" },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(response.status, body ? 201 : 200, path);
  return response.json();
}

try{
  for(let i=0;i<80;i++){
    try{if((await fetch(vars.get("baseUrl")+"/api/health")).ok)break;}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  for(const name of [
    "Health check","Register User","Login User","Current User","Register Recruiter","Login Recruiter","Current Recruiter",
    "My profile","Recruiter profile","Update my profile","Profile views","User activity","Add experience","Edit experience","Add education","Add skill",
    "Upload avatar","Upload cover","Upload image for post","View uploaded image (public static)",
    "People you may know","Send connection request to recruiter","Outgoing requests","Incoming requests (Recruiter)","Decline request (alternative)",
    "Send connection request to recruiter","Accept request (Recruiter)","My accepted connections","Endorse user skill (Recruiter)",
  ]) await send(name);
  const people = await request("/search?type=people&degree=1&location=dushanbe&company=demo+studio", "recruiter");
  assert.deepEqual(people.map(({ id }) => id), [vars.get("userId")]);
  assert.deepEqual(await request("/search?type=people&degree=2&degree=3", "recruiter"), []);
  assert.deepEqual(await request("/search?type=people&company=unknown", "recruiter"), []);
  for(const name of [
    "Delete experience","Delete education","Delete skill",
    "User follow status","Toggle follow user","Create company","My companies","Company details","Edit company","Company follow status","Toggle follow company",
    "Create job","List open jobs","Filter jobs","My recruiter jobs","Job details","Edit job","Toggle saved job","Saved jobs",
    "Upload CV","Download own CV","Apply to job","My applications","Job applications (Recruiter)","Download applicant CV (Recruiter)","Change application status","Close job",
    "Search All","Search People","Search Posts","Search Jobs","Search Companies","Search Suggestions",
    "List groups","Join group","List events","Join event","Leave event","Get preferences","Update preferences",
    "List feed","Network feed","Create post","Create image post","Create poll","Create repost","Create group post","Group feed","Leave group",
    "Post details","Edit post","React to post (Recruiter)","Remove reaction","Add comment (Recruiter)","Reply to comment","Toggle bookmark","Saved posts","Hashtag feed","Vote on poll",
    "List conversations",
  ])await send(name);
  const {io}=createRequire(new URL("../frontend/package.json",import.meta.url))("socket.io-client");
  const socket=io(vars.get("baseUrl"),{auth:{token:vars.get("userToken")},transports:["websocket"],reconnection:false,autoConnect:false});
  sockets.push(socket);
  await new Promise((resolve,reject)=>{socket.once("connect",resolve);socket.once("connect_error",reject);socket.connect();});
  const author = await request("/auth/me", "user");
  const postId = vars.get("postId");
  const commentPath = "/posts/" + postId + "/comments";
  const mentionEvent = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("No live mention notification")), 5000);
    socket.once("notification:new", (item) => { clearTimeout(timer); resolve(item); });
  });
  const [commented, mention] = await Promise.all([
    request(commentPath, "recruiter", {
      text: `Thanks @${author.firstName} ${author.lastName}!`,
      mentionIds: [author.id, author.id],
    }),
    mentionEvent,
  ]);
  assert.equal(commented.comments.at(-1).text, `Thanks @${author.firstName} ${author.lastName}!`);
  assert.equal(mention.type, "mention");
  assert.equal(mention.entityId, postId);
  assert.equal(mention.fromUserId, vars.get("recruiterId"));
  await request(commentPath, "recruiter", { text: "No mention in this comment.", mentionIds: [author.id] });
  const notifications = await request("/notifications", "user");
  assert.equal(notifications.items.filter(({ type }) => type === "mention").length, 1);
  assert.equal(notifications.items.find(({ id }) => id === mention.id)?.read, false);
  const result=await socket.timeout(5000).emitWithAck("message:send",{to:vars.get("recruiterId"),text:"Photo from collection test",image:png});
  assert.equal(result.ok,true);
  for(const name of ["Chat history with recruiter","Private chat image","User notifications","Recruiter notifications","Mark one notification read","Mark all notifications read","Delete post","Remove or cancel connection"])await send(name);
  assert.deepEqual([...items.keys()].filter(name=>!checked.has(name)),[]);
  console.log("PASS: "+checked.size+" collection requests, including file uploads and role-based requests, against an isolated Express server.");
}catch(error){console.error(error);console.error(logs);process.exitCode=1;}
finally{
  for(const socket of sockets)socket.disconnect();
  if(server.exitCode===null){const exited=once(server,"exit");server.kill();await exited;}
  await rm(temp,{recursive:true,force:true});
}
