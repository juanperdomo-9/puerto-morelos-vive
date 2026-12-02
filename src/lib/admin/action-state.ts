import type { z } from "zod";

/** What every panel server action returns to its form */
export type ActionState = {
  ok?: boolean;
  message?: string;
  /** Field name → error message */
  errors?: Record<string, string>;
};

/** Maps a failed Zod parse to per-field messages */
export function fieldErrors(error: z.ZodError, message: string): ActionState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, message, errors };
}
