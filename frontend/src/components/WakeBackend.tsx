"use client";

import { useEffect } from "react";
import { pingHealth } from "@/lib/backendWake";

/** Starts waking a sleeping backend while the visitor reads this page. Renders nothing. */
export function WakeBackend() {
  useEffect(() => {
    void pingHealth();
  }, []);
  return null;
}
