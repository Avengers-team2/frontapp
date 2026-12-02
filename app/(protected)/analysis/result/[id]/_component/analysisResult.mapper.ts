import type { AnalysisRunResult } from "@/types/analysis";
import type { ForecastResultView, ItemScoreCard } from "@/types/analysis-result";

// 백엔드 실행 결과(AnalysisRunResult)를 화면용(ForecastResultView)으로 바꾼다.
// 점수·추정 매출·주변 평균은 계산하지 않고 응답 값을 그대로 보여 준다.

export interface ResultContext {
  areaName?: string | null;
  industry?: string | null;
  industryCode?: string | null;
}

// 원 단위 금액 → 천 단위 콤마 (숫자만). 992066780496 → "992,066,780,496"
export function formatWon(v: number): string {
  return Math.round(v).toLocaleString("ko-KR");
}

// 소수 첫째 자리 점수. 99.94 → "99.9"
function formatScore(v: number): string {
  return v.toFixed(1);
}

export function toForecastView(r: AnalysisRunResult, ctx: ResultContext = {}): ForecastResultView {
  // 상단 문구: "2026년 1분기 최신 예측 (기준 데이터: 2025년 4분기)"
  // 주변 상권 데이터로 항상 예측하므로 상태와 무관하게 응답 값을 그대로 보여 준다
  const forecastLabel =
    r.예측_분기
      ? `${r.예측_분기} 최신 예측${r.기준_데이터 ? ` (기준 데이터: ${r.기준_데이터})` : ""}`
      : null;

  const itemScores: ItemScoreCard[] = (r.항목별_점수 ?? []).map((item) => ({
    name: item.항목,
    score: item.점수 != null ? formatScore(item.점수) : null,
    basis: item.근거 ?? null,
    reason: item.사유 ?? null,
  }));

  return {
    industryCode: ctx.industryCode ?? null,
    title: [ctx.areaName, ctx.industry].filter(Boolean).join(" · ") || "분석 결과",
    forecastLabel,
    predictedSales: r.예측_매출_합계 != null ? formatWon(r.예측_매출_합계) : null,
    peerAverage: r.주변_평균 != null ? formatWon(r.주변_평균) : null,
    combinationCount: r.선택_조합_수 ?? 0,
    totalScore: r.점수 ?? null,
    itemScores,
  };
}
