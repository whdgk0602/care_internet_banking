import { beforeEach, describe, expect, it } from "vitest";
import { getSessionId } from "./session";

describe("getSessionId", () => {
  beforeEach(() => localStorage.clear());

  it("creates and persists a UUID", () => {
    const id = getSessionId();
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(localStorage.getItem("firststep.sessionId")).toBe(id);
  });

  it("returns the same id on later calls", () => {
    expect(getSessionId()).toBe(getSessionId());
  });
});
