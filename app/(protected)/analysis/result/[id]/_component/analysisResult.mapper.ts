import type { AnalysisResultDetail, AnalysisRunResult } from "@/types/analysis";
import type { ChartItem, DetailCharts, ForecastResultView, ResultStat, ScoreItem, TrendPoint } from "@/types/analysis-result";

// 백엔드 실행 결과(AnalysisRunResult)를 화면용(ForecastResultView)으로 바꾼다.
// 점수·추정 매출·주변 평균은 계산하지 않고 응답 값을 그대로 보여 준다.

export interface ResultContext {
  areaName?: string | null;
  industry?: string | null;
  industryCode?: string | null;
}

// 원 단위 금액 → 천 단위 콤마 (숫자만). 992066780496 → "992,066,780,496"
export function formatKRW(v: number): string {
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)}억원`;
  if (v >= 1e4) return `${Math.round(v / 1e4).toLocaleString()}만원`;
  return `${v.toLocaleString()}원`;
}

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

// "20244" → "24.4Q"
export const shortQuarter = (q: string) => (/^\d{4}\d$/.test(q) ? `${q.slice(2, 4)}.${q.slice(4)}Q` : q);

// "20" → "20대", "60_이상" → "60대 이상"
const ageLabel = (k: string) => k.replace(/^(\d+)_(.+)$/, "$1대 $2").replace(/^(\d+)$/, "$1대");

// { 라벨: 값 } → 합계 대비 비중(%). 값이 비율이든 금액이든 상관없다. order 가 있으면 그 순서로 정렬한다.
function toShares(
  rec: Record<string, number> | undefined,
  order?: string[],
  labelFn: (k: string) => string = (k) => k,
): ChartItem[] | undefined {
  if (!rec) return undefined;
  const entries = Object.entries(rec).filter(([, v]) => typeof v === "number" && v >= 0);
  const sum = entries.reduce((acc, [, v]) => acc + v, 0);
  if (entries.length === 0 || sum <= 0) return undefined;
  const sorted = order ? [...entries].sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0])) : entries;
  return sorted.map(([label, v]) => ({ label: labelFn(label), value: (v / sum) * 100 }));
}

// 금액을 만원 단위 콤마 문자열로. unit(원)의 단위로 반올림한다. 예) 86,059,959,431원, unit 10만원 → "8,606,000만원"
export function formatManWon(v: number, unit: number): string {
  const man = (Math.round(v / unit) * unit) / 1e4;
  return `${man.toLocaleString("ko-KR")}만원`;
}

// 원 단위 → "약 81.9억 원" (억 단위, 소수 첫째 자리)
export function formatEok(v: number | null): string | null {
  if (v == null) return null;
  return `약 ${(v / 1e8).toFixed(1)}억 원`;
}

export function formatWon(v: number): string {
  return Math.round(v).toLocaleString("ko-KR");
}

export function toForecastView(r: AnalysisRunResult, ctx: ResultContext = {}): ForecastResultView {
  // 상단 문구: "2026년 1분기 최신 예측 (기준 데이터: 2025년 4분기)"
  const forecastLabel = r.예측_분기
    ? `${r.예측_분기} 최신 예측${r.기준_데이터 ? ` (기준 데이터: ${r.기준_데이터})` : ""}`
    : null;

  // 항목별 점수. 점수가 없으면 excluded 로 두고 사유를 근거 자리에 보여 준다.
  const scoreItems: ScoreItem[] = (r.항목별_점수 ?? []).map((item) => ({
    id: item.항목,
    label: item.항목,
    score: item.점수 ?? 0,
    // 50점 미만은 "보완 필요"(warn), 그 밖은 mapper 가 정하지 않고 ScoreBar 가 점수대로 강점·보통을 고른다
    tone: item.점수 != null && item.점수 < 50 ? "warn" : "default",
    excluded: item.점수 == null,
    detail: item.근거 ?? item.사유 ?? undefined,
    hint: item.항목 === "경쟁 환경" ? "점수가 낮을수록 같은 업종 점포가 많다는 뜻입니다." : undefined,
  }));

  const totalScore = r.점수 ?? null;

  return {
    industryCode: ctx.industryCode ?? null,
    title: [ctx.areaName, ctx.industry].filter(Boolean).join(" · ") || "분석 결과",
    forecastLabel,
    predictedSales: formatEok(r.예측_매출_합계),
    predictedNote: r.예측_매출_설명 ?? null,
    actualSales: formatEok(r.기준_분기_실제_매출 ?? null),
    actualNote: r.기준_분기_실제_매출_설명 ?? null,
    seoulRank: r.서울_상위?.설명 ?? null,
    substituteNote: r.대체_상권?.설명 ?? null,
    substitutePhrase: r.대체_상권 ? `${r.대체_상권.범위} 상권(${r.대체_상권.계산_상권_이름 ?? r.대체_상권.계산_상권_코드})` : null,
    noData: r.상태 === "데이터 없음",
    seoulAverage: r.서울_평균_매출 ? { sales: formatEok(r.서울_평균_매출.금액 ?? null), note: r.서울_평균_매출.설명 ?? null } : null,
    totalScore,
    headline: totalScore != null ? `종합 점수 ${totalScore}점` : "종합 점수를 표시할 수 없습니다",
    description: forecastLabel ?? "이 상권의 예측 기준 분기 정보가 없습니다.",
    scoreItems,
    dataQuarterLabel: r.기준_데이터 ?? "-",
    infoPanel: r.info_panel ?? undefined,
    referenceSales: r.reference_sales ?? undefined,
    charts: toDetailCharts(r.analysis_result_detail),
  };
}

// 아래 그래프·표용 값. 서버 상세 값(analysis_result_detail)을 화면 형태로 바꾼다. 없으면 빈 값이라 뼈대만 보인다.
export function toDetailCharts(d: AnalysisResultDetail | null | undefined): DetailCharts {
  const ft = d?.foot_traffic;
  const competition: ResultStat[] = [];
  if (d?.store_count != null) competition.push({ label: "같은 업종 점포 수", value: `${d.store_count}개` });
  if (d?.similar_store_count != null) competition.push({ label: "유사 업종 점포 수", value: `${d.similar_store_count}개` });
  return {
    competition: competition.length > 0 ? competition : undefined,
    salesByWeekday: toShares(d?.sales_by_weekday, WEEKDAYS),
    salesByHour: toShares(d?.sales_by_hour),
    customerByAge: toShares(d?.customer_by_age, undefined, ageLabel),
    customerByGender: toShares(d?.customer_by_gender),
    footTraffic: ft
      ? { byAge: toShares(ft.age, undefined, ageLabel), byHour: toShares(ft.hour), byWeekday: toShares(ft.weekday, WEEKDAYS) }
      : undefined,
    openCloseTrend: d?.open_close_trend?.length
      ? d.open_close_trend.map((t) => ({ ...t, quarter: shortQuarter(t.quarter) }))
      : undefined,
    risks: d?.risks ?? [],
    improvements: d?.improvements ?? [],
  };
}
