import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { readData, updateData } from "../utils/db.js";

const usersFile = "users.json";

function authError(status, message) {
  return Object.assign(new Error(message), { status });
}

function getSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error("JWT_SECRET is missing");
  return secret;
}

function sessionFor(user, secret) {
  const { id, firstName, lastName, email, role } = user;
  const token = jwt.sign({}, secret, { subject: id, expiresIn: "1d", algorithm: "HS256" });
  return { token, user: { id, firstName, lastName, email, role } };
}

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export async function registerUser(body) {
  const { password, role = "user" } = body;
  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const email = normalizeEmail(body.email);

  if (!firstName || !lastName) throw authError(400, "Enter your first and last name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw authError(400, "Enter a valid email.");
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw authError(400, "Use at least 8 characters and no more than 72 bytes for the password.");
  }
  if (role !== "user" && role !== "recruiter") throw authError(400, "Choose a valid role.");

  const secret = getSecret();
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: randomUUID(), firstName, lastName, email, role, passwordHash,
    headline: "", location: "", about: "", avatarUrl: "", coverUrl: "",
    experience: [], education: [], skills: [], createdAt: new Date().toISOString(),
  };

  await updateData(usersFile, (users) => {
    if (users.some((item) => normalizeEmail(item.email) === email)) {
      throw authError(409, "An account already uses this email.");
    }
    users.push(user);
  });

  return sessionFor(user, secret);
}

export async function loginUser(body) {
  const email = normalizeEmail(body.email);
  const { password } = body;
  if (!email || typeof password !== "string" || !password || Buffer.byteLength(password) > 72) {
    throw authError(400, "Enter your email and password.");
  }

  const users = await readData(usersFile);
  const user = users.find((item) => normalizeEmail(item.email) === email);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw authError(401, "Email or password is incorrect.");
  }

  return sessionFor(user, getSecret());
}

export async function findSessionUser(token) {
  const secret = getSecret();
  let payload;

  try {
    payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    throw authError(401, "Sign in again.");
  }

  const users = await readData(usersFile);
  const user = users.find((item) => item.id === payload.sub);
  if (!user) throw authError(401, "Sign in again.");

  const { id, firstName, lastName, email, role } = user;
  return { id, firstName, lastName, email, role };
}

