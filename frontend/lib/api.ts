export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "user" | "recruiter";
  avatarUrl?: string;
  coverUrl?: string;
  headline?: string;
};

export type Session = { token: string; user: User };

export const tokenKey = "linkedin-token";
export const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, options);
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new ApiError(error?.message ?? "The request failed.", response.status);
  }
  return response.status === 204 ? undefined as T : response.json();
}

