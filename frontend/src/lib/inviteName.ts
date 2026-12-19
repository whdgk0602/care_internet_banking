export const DEFAULT_INVITE_NAME = "손주";

const NAME_RULE = /^[가-힣A-Za-z]{1,10}$/;

/** Name the grandchild wants to be called in the practice. Anything outside the rule falls back to "손주". */
export function parseInviteName(raw: string | null): string {
  const trimmed = (raw ?? "").trim();
  return NAME_RULE.test(trimmed) ? trimmed : DEFAULT_INVITE_NAME;
}

export function isValidInviteName(raw: string): boolean {
  return NAME_RULE.test(raw.trim());
}
