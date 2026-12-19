"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ADMIN_TOKEN_KEY } from "@/lib/adminApi";
import { ApiError } from "@/lib/api";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; token: string }
  | { kind: "unauthorized" }
  | { kind: "failed" };

/** Runs the page's check with this token. Remembers a working token, forgets a rejected one. */
async function resolveStatus(token: string, check: (token: string) => Promise<void>): Promise<Status> {
  try {
    await check(token);
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    return { kind: "ready", token };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      return { kind: "unauthorized" };
    }
    return { kind: "failed" };
  }
}

/**
 * Token entry shared by the admin pages. `check` makes one owner-only request with the token
 * (and may keep what it loaded); the children render only after it succeeds. The token lives
 * only for this browser tab session.
 */
export function AdminGate({
  check,
  children,
  failedText = "불러오지 못했어요. 백엔드가 켜져 있는지 확인해주세요.",
}: {
  check: (token: string) => Promise<void>;
  children: (token: string, reload: () => void) => ReactNode;
  failedText?: string;
}) {
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const load = (value: string) => {
    setStatus({ kind: "loading" });
    void resolveStatus(value, check).then(setStatus);
  };

  useEffect(() => {
    const saved = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if (!saved) return;
    let cancelled = false;
    void resolveStatus(saved, check).then((next) => {
      if (!cancelled) setStatus(next);
    });
    return () => {
      cancelled = true;
    };
    // The check runs once with a saved token; later checks come from the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) load(input.trim());
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-bold">
          관리 토큰
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            autoComplete="off"
            className="min-h-11 rounded-lg border-2 border-stone-300 bg-white px-3 text-base font-normal"
          />
        </label>
        <button type="submit" className="min-h-11 rounded-lg bg-stone-900 px-5 font-bold text-white">
          보기
        </button>
      </form>

      {status.kind === "loading" && <p role="status">불러오는 중…</p>}
      {status.kind === "unauthorized" && (
        <p role="alert" className="font-bold text-red-700">
          토큰을 확인해주세요
        </p>
      )}
      {status.kind === "failed" && (
        <p role="alert" className="font-bold text-red-700">
          {failedText}
        </p>
      )}
      {status.kind === "ready" && children(status.token, () => load(status.token))}
    </>
  );
}
