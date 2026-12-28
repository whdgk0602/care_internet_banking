/**
 * Semantic locators: point at an element by what a person sees (its role and name) instead
 * of an id the app has to add. A ref looks like "@button:보내기", with "#2", "#3"… for later
 * elements that share a role and name. The same rules build a screen snapshot for the AI and
 * resolve the AI's answer back to an element, so both sides always agree.
 */

export type ElementRole = "button" | "link" | "textbox" | "field";

export type SnapshotElement = { ref: string; role: ElementRole; name: string; guideKey?: string };

/** popup is present (true) only while a modal dialog covers the screen; the title is then the dialog's. */
export type ScreenSnapshot = { title: string; elements: SnapshotElement[]; popup?: true };

const MAX_TEXT = 40;
const CANDIDATES = 'button, [role="button"], a[href], input, textarea, select, [data-guide-value]';
const DIGIT_RUN = /\d[\d,.\-]*\d[\d,.\-]*\d/g;

/** Collapses whitespace, masks runs of 3+ digits (balances, account numbers, typed values) and caps the length. */
export function sanitizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(DIGIT_RUN, "#").slice(0, MAX_TEXT);
}

function roleOf(el: HTMLElement): ElementRole {
  if (el.hasAttribute("data-guide-value")) return "field";
  if (el instanceof HTMLAnchorElement) return "link";
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    return "textbox";
  }
  return "button";
}

/** Text a person hears from a screen reader: decorative aria-hidden or hidden parts are left out. */
function spokenText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (node instanceof Element && (node.getAttribute("aria-hidden") === "true" || node.hasAttribute("hidden"))) return "";
  let text = "";
  for (const child of node.childNodes) text += spokenText(child);
  return text;
}

function textOfIds(ids: string): string {
  return ids
    .split(/\s+/)
    .map((id) => {
      const el = document.getElementById(id);
      return el ? spokenText(el) : "";
    })
    .join(" ");
}

function rawName(el: HTMLElement): string {
  const label = el.getAttribute("aria-label");
  if (label) return label;
  const labelledBy = el.getAttribute("aria-labelledby");
  if (labelledBy) return textOfIds(labelledBy);
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    const forLabel = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null;
    if (forLabel && spokenText(forLabel)) return spokenText(forLabel);
    const wrapping = el.closest("label");
    if (wrapping && spokenText(wrapping)) return spokenText(wrapping);
    return el.getAttribute("placeholder") ?? "";
  }
  return spokenText(el);
}

/**
 * Hidden by an attribute or by display:none on it or an ancestor. Next keeps recently visited pages
 * mounted under display:none, so their buttons and popups are in the document but not on screen.
 */
function isHidden(el: Element): boolean {
  if (el.closest("[hidden], [aria-hidden='true']")) return true;
  for (let node: Element | null = el; node; node = node.parentElement) {
    if (node instanceof HTMLElement && node.style.display === "none") return true;
    if (getComputedStyle(node).display === "none") return true;
  }
  return false;
}

function isExcluded(el: HTMLElement): boolean {
  if (el.closest("[data-guide-ui]")) return true;
  if (isHidden(el)) return true;
  // Keys of a number pad belong to their field: the field is the one element to point at.
  return el.parentElement?.closest("[data-guide-value]") != null;
}

type Located = { el: HTMLElement; ref: string; role: ElementRole; name: string };

function collect(root: ParentNode): Located[] {
  const seen = new Map<string, number>();
  const found: Located[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(CANDIDATES)) {
    if (isExcluded(el)) continue;
    const role = roleOf(el);
    const name = sanitizeText(rawName(el));
    const base = `@${role}:${name}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    found.push({ el, role, name, ref: count === 1 ? base : `${base}#${count}` });
  }
  return found;
}

/** What the screen offers, by role and name only: no values, no digits runs. */
export function takeSnapshot(root: ParentNode = document): ScreenSnapshot {
  const dialog = openDialog(root);
  const titleRoot = dialog ?? root;
  const shown = (selector: string) =>
    [...titleRoot.querySelectorAll<HTMLElement>(selector)].find((h) => !isHidden(h)) ?? null;
  const heading = shown("h1") ?? shown("h2");
  const snapshot: ScreenSnapshot = {
    title: heading ? sanitizeText(heading.textContent ?? "") : "",
    elements: collect(root).map(({ el, ref, role, name }) => {
      const guideKey = el.getAttribute("data-guide-key");
      return guideKey ? { ref, role, name, guideKey } : { ref, role, name };
    }),
  };
  if (dialog) snapshot.popup = true;
  return snapshot;
}

/** A modal dialog that is showing (not hidden), if any: a popup over the screen. */
function openDialog(root: ParentNode): HTMLElement | null {
  for (const el of root.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')) {
    if (!isHidden(el)) return el;
  }
  return null;
}

/** The ref of the element a tap landed in (the innermost one), or null when it landed on none. */
export function refOf(target: Element, root: ParentNode = document): string | null {
  let best: Located | null = null;
  for (const item of collect(root)) {
    if (item.el.contains(target) && (best === null || best.el.contains(item.el))) best = item;
  }
  return best?.ref ?? null;
}

/** The element a ref points at on the current screen, or null when it is not there (yet). */
export function locate(ref: string, root: ParentNode = document): HTMLElement | null {
  return collect(root).find((item) => item.ref === ref)?.el ?? null;
}
