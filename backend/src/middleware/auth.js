import { findSessionUser } from "../services/auth.js";

export async function requireAuth(request, response, next) {
  const [scheme, token] = (request.get("authorization") ?? "").trim().split(/\s+/);
  if (scheme.toLowerCase() !== "bearer" || !token) {
    return response.status(401).json({ message: "Sign in first." });
  }

  request.user = await findSessionUser(token);
  next();
}

