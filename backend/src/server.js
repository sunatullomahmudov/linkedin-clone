import { createServer } from "node:http";
import cors from "cors";
import express from "express";
import authRouter from "./routes/auth.js";
import { setupSocket } from "./socket.js";
import connectionsRouter from "./routes/connections.js";
import usersRouter from "./routes/users.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

const clientUrl = process.env.CLIENT_URL ?? "http://localhost:3000";
const localOrigins = ["http://localhost:3000", "http://localhost:3001"];
const allowedOrigins = process.env.NODE_ENV !== "production" && localOrigins.includes(clientUrl)
  ? localOrigins
  : [clientUrl];

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/connections", connectionsRouter);
app.use("/api/users", usersRouter);

app.use((error, _request, response, _next) => {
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
