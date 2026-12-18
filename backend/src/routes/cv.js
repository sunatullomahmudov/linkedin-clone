import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { readData, updateData } from "../utils/db.js";
const router = Router();
const directory = resolve("uploads","cv");
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req,file,cb) => cb(null,file.mimetype === "application/pdf") });
router.use(requireAuth);
router.post("/",requireRole("user"),(req,res,next) => {
  upload.single("file")(req,res,error => error ? res.status(400).json({message:"Upload a PDF up to 5 MB."}) : next());
},async (req,res) => {
  if (!req.file || req.file.buffer.subarray(0,5).toString() !== "%PDF-") return res.status(400).json({message:"Upload a valid PDF."});
  const id = randomUUID(), url = "/api/upload/cv/" + id;
  await mkdir(directory,{recursive:true});
  await writeFile(resolve(directory,id+".pdf"),req.file.buffer,{flag:"wx"});
  await updateData("cvUploads.json", rows => { rows.push({id,userId:req.user.id,url}); });
  res.status(201).json({url});
});
router.get("/:id",async(req,res) => {
  const upload = (await readData("cvUploads.json")).find(x=>x.id===req.params.id);
  if (!upload) return res.status(404).json({message:"CV not found."});
  if (upload.userId !== req.user.id) {
    const [applications,jobs] = await Promise.all([readData("applications.json"),readData("jobs.json")]);
    if (req.user.role !== "recruiter" || !applications.some(a => a.cvUrl===upload.url && jobs.some(j => j.id===a.jobId && j.recruiterId===req.user.id))) return res.status(403).json({message:"Access denied."});
  }
  res.set("Content-Type","application/pdf");
  res.set("Content-Disposition",'attachment; filename="cv.pdf"');
  res.sendFile(resolve(directory,upload.id+".pdf"));
});
export default router;
