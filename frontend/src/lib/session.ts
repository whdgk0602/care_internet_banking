const KEY = "firststep.sessionId";

/** Anonymous per-browser id. Never tied to a person. */
export function getSessionId(): string {
  const existing = localStorage.getItem(KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(KEY, id);
  return id;
}
