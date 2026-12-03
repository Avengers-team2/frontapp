"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AnalysisPending from "./AnalysisPending";
import ResultSkeleton from "./ResultSkeleton";
import DownloadButton from "./DownloadButton";
import SaveButton from "./SaveButton";
import { useAreaStores } from "./useAreaStores";
import MapContainer from "./MapContainer";
import ForecastResult from "./result/ForecastResult";
import { useAnalysisResult } from "./useAnalysisResult";
import "../../../../../../keyframes/analysis-result.keyframe.css";


export default function ResultContainer({ id }: { id: string }) {
  const router = useRouter();
  const { isPending, steps, result, error } = useAnalysisResult(id);

  // 선택 업종의 점포 (지도 마커 + 경쟁 현황 카드). 분석 결과를 기다리지 않고 바로 부른다.
  // 업종 코드와 상권 코드는 입력 화면이 URL 에 남긴 값을 쓴다. 점포를 못 불러와도 분석 결과 화면은 막지 않는다.
  const searchParams = useSearchParams();
  const stores = useAreaStores(
    searchParams.get("area"),
    searchParams.get("industryCode") ?? undefined,
    searchParams.get("brand"),
  );

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {html.style.overflow = prev;};
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-0 top-0 z-20 overflow-hidden bg-bg font-noto print:static print:overflow-visible print:bg-white">
      {/* 지도 컴포넌트 */}
      <div className={`absolute inset-0 print:hidden ${isPending ? "pointer-events-none blur-sm" : ""}`}>
        <MapContainer stores={stores} />
      </div>

      {/* 분석창 영역 */}
      <div
        data-print-area
        className={`absolute bottom-4 right-4 top-25 flex w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-xl lg:w-[480px] print:static print:mx-auto print:block print:w-[480px] print:overflow-visible print:rounded-none print:shadow-none print:[print-color-adjust:exact] ${
          isPending ? "pointer-events-none blur-sm" : ""
        }`}
      >
        <div
          // 기본스크롤 설정
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 print:overflow-visible print:p-0"
        >
          {result ? (
            <ForecastResult result={result} inputId={id} stores={stores} />
          ) : error ? (
            <div className="space-y-6">
              <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger-strong">
                계산이 실패했습니다. {error}
              </p>
              <ResultSkeleton />
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => router.push("/analysis")}
                  className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-surface"
                >
                  입력 화면으로 돌아가기
                </button>
              </div>
            </div>
          ) : (
            <ResultSkeleton />
          )}
        </div>
        {/* 스크롤과 상관없이 항상 보이는 아래 칸 */}
        {result && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-6 py-3 print:hidden">
            <Link
              href={`/report-job?analysis=${encodeURIComponent(id)}`}
              className="rounded-xl bg-linear-to-r from-main-dark via-[#1D5466] via-55% to-sub px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              기획서 AI 분석에 연결하기
            </Link>
            <div className="flex items-center gap-1.5">
              <SaveButton inputId={id} />
              <DownloadButton fileName={`${result.title} 상권분석`} disabled={!!stores.isLoading} />
            </div>
          </div>
        )}
      </div>

      {isPending && (
        <AnalysisPending steps={steps} onCancel={() => router.push("/analysis")} />
      )}
    </div>
  );
}
