import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});

// jsdom has no layout, so window.scrollTo is "not implemented"; screens call it on every change.
window.scrollTo = (() => {}) as typeof window.scrollTo;
