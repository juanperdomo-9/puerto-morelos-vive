"use client";

import { useState } from "react";

/**
 * A field's server-side error that hides as soon as the user edits the
 * field, and shows again if the next submit returns it once more.
 * `version` must change on every submit (the action state object does).
 */
export function useFieldError(error: string | undefined, version: unknown) {
  const [dismissedFor, setDismissedFor] = useState<unknown>(null);
  const visible = error && dismissedFor !== version ? error : undefined;
  return [visible, () => setDismissedFor(version)] as const;
}
