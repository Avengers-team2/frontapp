"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, Check } from "lucide-react";
import MyPageToast from "@/app/(protected)/my-page/_component/MyPageToast";
import { ApiError, saveAnalysis } from "@/api/analysis/analysis.api";
import { toLoginHref } from "@/lib/loginRedirect";

// 분석 결과 저장하기 (POST /analyses/{input_id}/save). 실행이 끝난 뒤에만 누를 수 있다.
const TOAST_MS = 2500;

export default function SaveButton({ inputId }: { inputId: string }) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      setMessage(null);
    },
    [],
  );

  const notify = (text: string) => {
    window.clearTimeout(timer.current);
    setMessage(text);
    timer.current = window.setTimeout(() => setMessage(null), TOAST_MS);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveAnalysis(inputId);
      setSaved(true);
      notify("저장되었습니다");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        notify("로그인 후 저장할 수 있습니다");
        window.location.href = toLoginHref();
      } else if (e instanceof ApiError && e.status === 404) {
        notify("분석 조건을 찾을 수 없습니다");
      } else if (e instanceof ApiError && e.status === 503) {
        notify("잠시 후 다시 시도해 주세요");
      } else {
        notify(e instanceof ApiError ? e.message : "저장하지 못했습니다. 잠시 후 다시 시도해 주세요");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleSave}
        disabled={saving || saved}
        aria-label={saved ? "저장됨" : "분석결과 저장하기"}
        title={saved ? "저장됨" : "분석결과 저장하기"}
        className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-point-blue bg-white text-point-blue transition-colors hover:bg-point-blue-50 disabled:cursor-default disabled:opacity-50"
      >
        {saved ? <Check aria-hidden className="size-5" /> : <Bookmark aria-hidden className="size-5" />}
      </button>
      <div role="status">
        {/* ✓ 표시가 있는 마이페이지 알림창을 그대로 쓴다 */}
        <MyPageToast message={message} compact />
      </div>
    </>
  );
}
