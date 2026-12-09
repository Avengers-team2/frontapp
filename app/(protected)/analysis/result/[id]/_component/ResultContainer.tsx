"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AnalysisPending from "./AnalysisPending";
import DownloadButton from "./DownloadButton";
import SaveButton from "./SaveButton";
import { saveAnalysis } from "@/api/analysis/analysis.api";
import { useAreaStores } from "./useAreaStores";
import { getMySavedAnalysesApi } from "@/app/(protected)/my-page/_lib/myAnalysis.api";
import { ApiError, saveAnalysis } from "@/api/analysis/analysis.api";
import { toLoginHref } from "@/lib/loginRedirect";
import MapContainer from "./MapContainer";
import ForecastResult from "./result/ForecastResult";
import { useAnalysisResult } from "./useAnalysisResult";
import { useAnalysisBatch } from "./useAnalysisBatch";
import type { AnalysisBatchItem } from "@/app/(protected)/analysis/_component/analysis.data";
import type { DetailCharts, ForecastResultView, ScoreItem } from "@/types/analysis-result";

// 결과가 아직 없을 때 같은 레이아웃을 회색 뼈대로 그리기 위한 빈 값
const PLACEHOLDER_SCORE_LABELS = ["매출", "예산", "경쟁 환경", "고객층", "시간대", "안정성"];
const EMPTY_CHARTS: DetailCharts = { risks: [], improvements: [] };
function placeholderView(title: string): ForecastResultView {
  const scoreItems: ScoreItem[] = PLACEHOLDER_SCORE_LABELS.map((label) => ({ id: label, label, score: 0, tone: "default", excluded: true, detail: "" }));
  return {
    industryCode: null,
    title,
    forecastLabel: null,
    predictedSales: null,
    predictedNote: null,
    actualSales: null,
    actualNote: null,
    seoulRank: null,
    substituteNote: null,
    substitutePhrase: null,
    noData: false,
    seoulAverage: null,
    totalScore: null,
    headline: "",
    description: "",
    scoreItems,
    dataQuarterLabel: "-",
    charts: EMPTY_CHARTS,
  };
}
import "../../../../../../keyframes/analysis-result.keyframe.css";


export default function ResultContainer({ id }: { id: string }) {
  const router = useRouter();
  const { isPending, steps, result, error } = useAnalysisResult(id);
  const batch = useAnalysisBatch(id);
  const [goingToReport, setGoingToReport] = useState(false);

  // 기획서 AI 분석으로 넘어가기 전에 이 분석결과를 저장한다 (이미 저장돼 있으면 저장은 건너뛴다).
  // 저장에 실패하면 넘어가지 않고 알린다. 넘어갈 때 ?analysis= 로 이 분석을 같이 넘긴다.
  const goReportJob = async () => {
    if (goingToReport) return;
    setGoingToReport(true);
    try {
      const alreadySaved = await getMySavedAnalysesApi()
        .then((res) => (res.data ?? []).some((a) => String(a.input_id) === id))
        .catch(() => false);
      if (!alreadySaved) await saveAnalysis(id);
      router.push(`/report-job?analysis=${encodeURIComponent(id)}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        window.location.href = toLoginHref();
        return;
      }
      window.alert("분석결과를 저장하지 못해 기획서 AI 분석으로 넘어가지 않았어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setGoingToReport(false);
    }
  };

  // 기획서 화면의 "+ 새 상권 분석"으로 들어왔는지 (안내 문구용)
  const [fromReport, setFromReport] = useState(false);
  useEffect(() => {
    try { setFromReport(sessionStorage.getItem("reportLinkFrom") === "1"); } catch { /* 무시 */ }
  }, []);
  // 저장 상태 표시(SaveButton)가 바로 따라오도록 key 를 바꿔 다시 확인하게 한다
  const [saveKey, setSaveKey] = useState(0);
  const [linking, setLinking] = useState(false);

  // 기획서 AI 분석에 연결: 저장부터 하고 이동. 이미 저장됐거나 저장에 실패해도 이동은 한다
  // (실패하면 기획서 화면에서 "저장되지 않은 분석" 안내가 뜬다)
  const linkToReport = async () => {
    if (linking) return;
    setLinking(true);
    try {
      await saveAnalysis(id);
      setSaveKey((k) => k + 1);
    } catch {
      /* 이미 저장된 경우 등 오류는 무시 */
    }
    try { sessionStorage.removeItem("reportLinkFrom"); } catch { /* 무시 */ }
    router.push(`/report-job?analysis=${encodeURIComponent(id)}`);
  };

  // 탭 이동: 그 분석의 상권·업종을 URL 에 실어 다시 연다
  const openTab = (item: AnalysisBatchItem) => {
    const query = new URLSearchParams({
      area: item.areaCode,
      areaName: item.areaName,
      industry: item.industryName,
      industryCode: item.industryCode,
    });
    router.push(`/analysis/result/${item.id}?${query.toString()}`);
  };
  // 탭 닫기: 닫기 전에 먼저 물어본다. 저장(북마크)된 결과는 마이페이지에 남고, 저장하지 않은 결과는 사라진다는 것을 알린다.
  // 목록에서 빼고, 지금 보던 탭이었으면 남은 첫 번째로 옮긴다
  const closeTab = async (item: AnalysisBatchItem) => {
    const saved = await getMySavedAnalysesApi()
      .then((res) => (res.data ?? []).some((a) => String(a.input_id) === item.id))
      .catch(() => false);
    const message = saved
      ? "선택한 탭을 삭제합니다.\n마이페이지에서 저장된 분석결과를 보실 수 있습니다."
      : "분석 결과가 사라집니다. 닫으시겠습니까?\n마이페이지에 저장하지 않은 결과는 사라집니다.";
    if (!window.confirm(message)) return;
    const rest = batch.items.filter((x) => x.id !== item.id);
    batch.removeItem(item.id);
    if (item.id === id && rest[0]) openTab(rest[0]);
  };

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
        <MapContainer stores={stores} inputId={id} />
      </div>

      {/* 분석창 영역 */}
      {/* 여러 분석을 한 번에 만들었을 때: 패널 위에 탭으로 붙는다 (지금 보는 탭은 흰색, 나머지는 회색) */}
      {batch.items.length > 1 && (
        <div className="absolute right-4 top-[96px] z-10 flex w-[calc(100vw-2rem)] items-end gap-1 print:hidden lg:w-[520px]">
          {batch.items.map((item) => {
            const active = item.id === id;
            return (
              <div
                key={item.id}
                className={`relative flex h-12 min-w-0 flex-1 flex-col justify-center rounded-t-xl px-3 shadow-[0_-4px_8px_-4px_rgba(11,27,51,0.18)] ${active ? "z-10 bg-white" : "bg-[#e9edf3]"}`}
              >
                <button type="button" aria-current={active} onClick={() => !active && openTab(item)} className="min-w-0 pr-4 text-left">
                  <span className="block truncate text-[14px] font-bold text-main-dark">{item.areaName} · {item.industryName}</span>
                </button>
                <button type="button" aria-label={`${item.areaName} 분석 탭 닫기`} onClick={() => closeTab(item)} className="absolute right-2 top-1.5 text-[14px] leading-none text-ink-300 hover:text-ink-700">×</button>
              </div>
            );
          })}
        </div>
      )}

      <div
        data-print-area
        className={`break-keep absolute bottom-4 right-4 ${batch.items.length > 1 ? "top-[143px] rounded-t-none" : "top-25 rounded-3xl"} flex w-[calc(100vw-2rem)] flex-col overflow-hidden bg-white shadow-xl lg:w-[520px] print:static print:mx-auto print:block print:w-[480px] print:overflow-visible print:rounded-none print:shadow-none print:[print-color-adjust:exact] ${
          isPending ? "pointer-events-none blur-sm" : ""
        }`}
      >
        <div
          // 기본스크롤 설정
          data-lenis-prevent
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 print:overflow-visible print:p-0"
        >
          {/* 로딩 중(블러 상태)에는 결과 화면을 아예 그리지 않는다. 그래야 그래프·점수 애니메이션이 블러가 풀린 뒤에 시작된다 */}
          {!isPending && (
            <ForecastResult
              result={result ?? placeholderView([searchParams.get("areaName"), searchParams.get("industry")].filter(Boolean).join(" · "))}
              inputId={id}
              stores={stores}
              placeholder={!result}
            />
          )}
          {error && !result && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => router.push("/analysis")}
                className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-surface"
              >
                입력 화면으로 돌아가기
              </button>
            </div>
          )}
        </div>
        {/* 스크롤과 상관없이 항상 보이는 아래 칸 */}
        {result && (
          <div className="flex shrink-0 items-center justify-between gap-6 border-t border-line px-6 py-3 print:hidden">
            <div className="flex items-center gap-2">
              <Link
                href={`/support?input_id=${encodeURIComponent(id)}`}
                className="rounded-xl bg-main-dark whitespace-nowrap px-3 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-sub"
              >
                관련 지원사업 보러가기
              </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={linkToReport}
                  disabled={linking}
                  className={`rounded-xl bg-linear-to-r from-main-dark via-[#1D5466] via-55% to-sub whitespace-nowrap px-3 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${fromReport ? "ring-[2px] ring-[#2bb5a0] ring-offset-[2px]" : ""}`}
                >
                  기획서 AI 분석에 연결하기
                </button>
                {fromReport && (
                  <span className="absolute bottom-full left-0 z-10 mb-[8px] whitespace-nowrap rounded-[8px] border border-[#2bb5a0] bg-[#e6f7f4] px-[10px] py-[4px] text-[12px] leading-[18px] font-bold text-[#0b7468] shadow-[0_2px_6px_rgba(11,27,51,0.12)]">
                    기획서 화면으로 연결돼요
                    <span className="absolute -bottom-[4px] left-[20px] size-[8px] rotate-45 border-r border-b border-[#2bb5a0] bg-[#e6f7f4]" />
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <SaveButton key={saveKey} inputId={id} />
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
