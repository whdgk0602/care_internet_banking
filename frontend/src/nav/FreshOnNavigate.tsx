"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * Next keeps recently visited pages alive with their state. Picking the same destination again must
 * start a new attempt, not reopen the old one mid-way or already arrived: a fresh push or replace
 * changes bfcacheId and remounts the children; back/forward keeps them as they were.
 */
export function FreshOnNavigate({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
