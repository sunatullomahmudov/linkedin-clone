import { loginUser, registerUser } from "../services/auth.js";

export async function register(request, response) {
  const session = await registerUser(request.body ?? {});
  response.status(201).json(session);
}

export async function login(request, response) {
  const session = await loginUser(request.body ?? {});
  response.json(session);
}

export function me(request, response) {
  response.json(request.user);
}

