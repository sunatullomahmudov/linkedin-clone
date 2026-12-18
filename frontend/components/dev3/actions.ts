"use server";

import { ApiError, apiRequest } from "@/lib/api";

export async function toggleSavedJob(jobId: string, token: string): Promise<{ok: true; isSaved: boolean} | {ok: false; message: string}> {
  if (!token || typeof token !== "string" || typeof jobId !== "string" || !/^[a-zA-Z0-9-]+$/.test(jobId)) {
    return {ok: false, message: "Sign in and select a valid job."};
  }
  try {
    const result = await apiRequest<{isSaved: boolean}>(`/jobs/${encodeURIComponent(jobId)}/save`, {
      method: "POST",
      headers: {Authorization: `Bearer ${token}`},
      cache: "no-store",
    });
    return {ok: true, isSaved: result.isSaved};
  } catch (error) {
    return {ok: false, message: error instanceof ApiError ? error.message : "Could not save this job."};
  }
}
