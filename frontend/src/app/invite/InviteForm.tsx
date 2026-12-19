"use client";

import { useState } from "react";
import { isValidInviteName } from "@/lib/inviteName";

const button = "min-h-14 w-full rounded-2xl bg-violet-800 px-4 text-xl font-bold text-white";

export function InviteForm() {
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const trimmed = name.trim();
  const valid = isValidInviteName(trimmed);
  const link = valid ? `${window.location.origin}/practice?name=${encodeURIComponent(trimmed)}` : null;

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false); // the link stays on screen to copy by hand
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-2 text-lg font-bold text-stone-900">
        받는 분 이름
        <input
          value={name}
          maxLength={10}
          onChange={(e) => {
            setName(e.target.value);
            setCopied(false);
          }}
          placeholder="예: 민수"
          className="min-h-14 rounded-xl border-2 border-stone-300 px-4 text-xl font-normal"
        />
      </label>
      <p className="text-base text-stone-600">
        연습 화면의 &apos;받는 분&apos;에 이 이름이 나와요. 이름은 화면에만 쓰이고 저장되지 않아요.
      </p>

      {trimmed !== "" && !valid && (
        <p role="alert" className="text-lg font-bold text-red-700">
          한글이나 영문 10자까지 넣을 수 있어요
        </p>
      )}

      {link && (
        <div className="flex flex-col gap-3 rounded-2xl bg-violet-50 p-4">
          <p className="text-lg font-bold text-stone-900">할머니·할아버지께 이 링크를 카톡으로 보내주세요</p>
          <p data-testid="invite-link" className="break-all rounded-lg bg-white p-3 text-base text-stone-800">
            {link}
          </p>
          <button type="button" className={button} onClick={copy}>
            링크 복사
          </button>
          {copied && <p role="status" className="text-lg text-stone-700">복사했어요</p>}
        </div>
      )}
    </div>
  );
}
