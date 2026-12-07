"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark } from "lucide-react";
import MyPageToast from "@/app/(protected)/my-page/_component/MyPageToast";
import { ApiError, saveAnalysis } from "@/api/analysis/analysis.api";
import { deleteSavedAnalysesApi, getMySavedAnalysesApi } from "@/app/(protected)/my-page/_lib/myAnalysis.api";
import { toLoginHref } from "@/lib/loginRedirect";

// 분석 결과 저장/저장 해제. 저장은 POST /analyses/{input_id}/save, 해제는 DELETE /analyses/saved 를 쓴다.
// 실행이 끝난 뒤에만 누를 수 있다.
const TOAST_MS = 2500;

export default function SaveButton({ inputId }: { inputId: string }) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef(0);

  // 들어올 때 이미 저장된 분석인지 확인한다 (로그인하지 않았으면 저장 안 된 것으로 둔다)
  useEffect(() => {
    let cancelled = false;
    const numericId = Number(inputId);
    getMySavedAnalysesApi()
      .then((res) => {
        if (!cancelled) setSaved((res.data ?? []).some((a) => a.input_id === numericId));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [inputId]);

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

  // 저장돼 있으면 해제, 아니면 저장 (다시 누르면 토글)
  const handleSave = async () => {
    setSaving(true);
    try {
      if (saved) {
        await deleteSavedAnalysesApi([Number(inputId)]);
        setSaved(false);
        notify("저장이 해제되었습니다");
      } else {
        await saveAnalysis(inputId);
        setSaved(true);
        notify("저장되었습니다");
      }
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
        disabled={saving}
        aria-label={saved ? "저장 해제하기" : "분석결과 저장하기"}
        aria-pressed={saved}
        title={saved ? "저장 해제하기" : "분석결과 저장하기"}
        className={`flex size-11 cursor-pointer items-center justify-center rounded-xl border border-point-blue transition-colors disabled:cursor-default disabled:opacity-50 ${
          saved ? "bg-point-blue text-white hover:bg-point-blue/90" : "bg-white text-point-blue hover:bg-point-blue-50"
        }`}
      >
        <Bookmark aria-hidden className={saved ? "size-5 fill-current" : "size-5"} />
      </button>
      <div role="status">
        {/* ✓ 표시가 있는 마이페이지 알림창을 그대로 쓴다 */}
        <MyPageToast message={message} compact />
      </div>
    </>
  );
}
