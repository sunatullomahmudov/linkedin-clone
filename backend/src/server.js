import { createServer } from "node:http";
import cors from "cors";
import express from "express";
import { join } from "node:path";
import authRouter from "./routes/auth.js";
import { setupSocket } from "./socket.js";
import connectionsRouter from "./routes/connections.js";
import usersRouter from "./routes/users.js";
import companiesRouter from "./routes/companies.js";
import jobsRouter from "./routes/jobs.js";
import applicationsRouter from "./routes/applications.js";
import cvRouter from "./routes/cv.js";
import conversationsRouter from "./routes/conversations.js";
import followsRouter from "./routes/follows.js";
import searchRouter from "./routes/search.js";
import uploadsRouter from "./routes/uploads.js";
import postsRouter from "./routes/posts.js";
import notificationsRouter from "./routes/notifications.js";
import communityRouter from "./routes/community.js";
import preferencesRouter from "./routes/preferences.js";
import docsRouter from "./docs/router.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

const clientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";
const localOrigins = ["http://localhost:3000", "http://localhost:3001"];
const allowedOrigins = process.env.NODE_ENV !== "production" && localOrigins.includes(clientUrl)
  ? localOrigins
  : [clientUrl];

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(docsRouter);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/connections", connectionsRouter);
app.use("/api/users", usersRouter);
app.use("/api/companies", companiesRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/applications", applicationsRouter);
app.use("/api/upload/cv", cvRouter);
app.use("/api/conversations", conversationsRouter);
app.use("/api/follow", followsRouter);
app.use("/api/search", searchRouter);
app.use("/api/upload", uploadsRouter);
app.use("/api/posts", postsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/community", communityRouter);
app.use("/api/preferences", preferencesRouter);
app.use("/uploads/images", express.static(join(process.cwd(), "uploads", "images"), { setHeaders: (response) => response.setHeader("X-Content-Type-Options", "nosniff") }));

app.use((error, _request, response, _next) => {
  if (error.name === "MulterError") {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return response.status(status).json({ message: "Upload one image up to 2 MB." });
  }

  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  const message = status >= 500 ? "The server could not complete the request." : error.message;
  response.status(status).json({ message });
});

const httpServer = createServer(app);
setupSocket(httpServer, allowedOrigins);

httpServer.listen(port, () => {
  console.log(`Express API: http://localhost:${port}`);
});
