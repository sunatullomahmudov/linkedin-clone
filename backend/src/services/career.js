import { randomUUID } from "node:crypto";
import { readData, updateData } from "../utils/db.js";
import { getSocketServer } from "../socket.js";

export const fail = (status, message) => Object.assign(new Error(message), { status });
const now = () => new Date().toISOString();
const field = (value) => typeof value === "string" ? value.trim() : "";
function required(value, name) {
  const result = field(value);
  if (!result) throw fail(400, name + " is required.");
  return result;
}
function found(value, name) { if (!value) throw fail(404, name + " not found."); return value; }
function owns(value, id) { if (value !== id) throw fail(403, "You cannot edit this resource."); }
function companyFields(body) {
  const website = field(body.website), logoUrl = field(body.logoUrl);
  for (const value of [website, logoUrl]) {
    if (value && !/^https?:\/\//i.test(value)) throw fail(400, "Use an HTTP or HTTPS URL.");
  }
  return { name: required(body.name, "Company name"), logoUrl, industry: field(body.industry), size: field(body.size), location: field(body.location), about: field(body.about), website };
}
export async function createCompany(user, body) {
  const company = { id: randomUUID(), ownerId: user.id, ...companyFields(body), createdAt: now() };
  return updateData("companies.json", rows => { rows.push(company); return company; });
}
export function editCompany(user, id, body) {
  return updateData("companies.json", rows => {
    const company = found(rows.find(x => x.id === id), "Company");
    owns(company.ownerId, user.id);
    Object.assign(company, companyFields({ ...company, ...body }));
    return company;
  });
}
export async function getCompany(user, id) {
  const [companies, jobs, follows] = await Promise.all(["companies.json", "jobs.json", "follows.json"].map(readData));
  const company = found(companies.find(x => x.id === id), "Company");
  const followers = follows.filter(x => x.targetType === "company" && x.targetId === id);
  return { ...company, followersCount: followers.length, isFollowing: followers.some(x => x.followerId === user.id), jobs: jobs.filter(x => x.companyId === id && x.isOpen) };
}
export async function myCompanies(user) { return (await readData("companies.json")).filter(x => x.ownerId === user.id); }
export async function toggleCompanyFollow(user,id) {
  const company = await getCompany(user,id);
  const following = await updateData("follows.json", rows => {
    const index = rows.findIndex(x=>x.followerId===user.id&&x.targetType==="company"&&x.targetId===id);
    if(index>=0){rows.splice(index,1);return false;}
    rows.push({id:randomUUID(),followerId:user.id,targetType:"company",targetId:id,createdAt:now()});
    return true;
  });
  if(following&&company.ownerId!==user.id)await notify(company.ownerId,"follow",user.id,id);
  return {isFollowing:following};
}
function jobFields(body) {
  const type = required(body.type, "Type"), level = required(body.level, "Level");
  if (!["remote", "office", "hybrid"].includes(type) || !["junior", "middle", "senior"].includes(level)) throw fail(400, "Invalid type or level.");
  if (!Array.isArray(body.requirements) || !body.requirements.every(x => typeof x === "string")) throw fail(400, "Requirements must be a list of strings.");
  return { title: required(body.title, "Title"), location: required(body.location, "Location"), type, level, description: required(body.description, "Description"), requirements: body.requirements.map(field).filter(Boolean) };
}
export async function createJob(user, body) {
  const company = found((await readData("companies.json")).find(x => x.id === body.companyId), "Company");
  owns(company.ownerId, user.id);
  const job = { id: randomUUID(), companyId: company.id, recruiterId: user.id, ...jobFields(body), isOpen: true, createdAt: now() };
  return updateData("jobs.json", rows => { rows.push(job); return job; });
}
export function editJob(user, id, body, close = false) {
  return updateData("jobs.json", rows => {
    const job = found(rows.find(x => x.id === id), "Job");
    owns(job.recruiterId, user.id);
    if (close) job.isOpen = false;
    else Object.assign(job, jobFields({ ...job, ...body }));
    return job;
  });
}
async function jobData(user) {
  const [jobs, companies, saved, applications] = await Promise.all(["jobs.json","companies.json","savedJobs.json","applications.json"].map(readData));
  return jobs.map(job => ({ ...job, company: companies.find(x => x.id === job.companyId)?.name ?? "", logoUrl: companies.find(x => x.id === job.companyId)?.logoUrl ?? "", isSaved: saved.some(x => x.userId === user.id && x.jobId === job.id), hasApplied: applications.some(x => x.userId === user.id && x.jobId === job.id) }));
}
export async function listJobs(user, query) {
  return (await jobData(user)).filter(x => x.isOpen && (!query.type || x.type === query.type) && (!query.level || x.level === query.level) && (!query.location || x.location.toLowerCase().includes(String(query.location).toLowerCase()))).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
}
export async function getJob(user,id) { return found((await jobData(user)).find(x => x.id === id), "Job"); }
export async function savedJobs(user) { return (await jobData(user)).filter(x => x.isSaved); }
export async function myJobs(user) { return (await jobData(user)).filter(x => x.recruiterId === user.id); }
export async function toggleSaved(user,id) {
  await getJob(user,id);
  return updateData("savedJobs.json", rows => {
    const i = rows.findIndex(x => x.userId === user.id && x.jobId === id);
    if (i >= 0) { rows.splice(i,1); return { isSaved: false }; }
    rows.push({ id: randomUUID(), userId: user.id, jobId: id, createdAt: now() }); return { isSaved: true };
  });
}
async function notify(userId,type,fromUserId,entityId) {
  const notification = { id: randomUUID(), userId, type, fromUserId, entityId, read: false, createdAt: now() };
  await updateData("notifications.json", rows => { rows.push(notification); });
  getSocketServer()?.to(userId).emit("notification:new", notification);
}
export async function apply(user,id,body) {
  if (user.role !== "user") throw fail(403, "Only job seekers can apply.");
  const job = await getJob(user,id);
  if (!job.isOpen) throw fail(400, "This job is closed.");
  const cvUrl = required(body.cvUrl,"CV");
  const uploads = await readData("cvUploads.json");
  if (!uploads.some(x => x.userId === user.id && x.url === cvUrl)) throw fail(400,"Upload your own PDF first.");
  const application = { id: randomUUID(), jobId: id, userId: user.id, coverLetter: required(body.coverLetter,"Cover letter"), cvUrl, status: "new", createdAt: now() };
  await updateData("applications.json", rows => {
    if (rows.some(x => x.jobId === id && x.userId === user.id)) throw fail(409,"You already applied.");
    rows.push(application);
  });
  await notify(job.recruiterId, "application", user.id, id);
  return application;
}
export async function myApplications(user) {
  const [rows,jobs] = await Promise.all([readData("applications.json"),jobData(user)]);
  return rows.filter(x => x.userId === user.id).map(x => ({ ...x, job: jobs.find(j => j.id === x.jobId) }));
}
export async function jobApplications(user,id) {
  const job = await getJob(user,id); owns(job.recruiterId,user.id);
  const [rows,users] = await Promise.all([readData("applications.json"),readData("users.json")]);
  return rows.filter(x => x.jobId === id).map(x => { const u = users.find(y => y.id === x.userId); return { ...x, applicant: u ? { id:u.id, firstName:u.firstName,lastName:u.lastName, headline:u.headline } : null }; });
}
export async function changeStatus(user,id,status) {
  if (!["new","reviewed","interview","rejected"].includes(status)) throw fail(400,"Invalid status.");
  const applications = await readData("applications.json");
  const application = found(applications.find(x => x.id === id),"Application");
  const job = await getJob(user,application.jobId); owns(job.recruiterId,user.id);
  const result = await updateData("applications.json", rows => {
    const row = found(rows.find(x => x.id === id),"Application"); row.status = status; return row;
  });
  await notify(result.userId,"application_status",user.id,result.jobId);
  return result;
}
