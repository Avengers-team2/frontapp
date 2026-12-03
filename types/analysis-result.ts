// 분석 결과 화면 타입. 백엔드 응답(types/analysis.ts 의 AnalysisRunResult)을 화면 형태로 바꿔 넣는다.
import type { InfoPanel, ReferenceSales } from "./analysis";

export type AnalysisStepStatus = "done" | "running" | "waiting";

export interface AnalysisStep {
  id: string;
  title: string;
  description: string;
  status: AnalysisStepStatus;
}

export type ScoreTone = "default" | "warn";

// 항목별 점수 한 칸 (레이더 차트·막대). 점수가 없는 항목은 excluded 로 두고 점수 자리에 "?"를 보여 준다.
export interface ScoreItem {
  id: string;
  label: string;
  score: number; // 0 ~ 100
  tone: ScoreTone;
  excluded?: boolean;
  detail?: string; // 점수 근거 한 줄, 점수가 없으면 사유
  hint?: string; // 점수 방향 설명 (예: 경쟁 환경은 점수가 낮을수록 점포가 많다)
  // 폐업 위험도: 점수 대신 위험도(%)로 보여 준다 (지금 응답에는 없어서 쓰지 않는다)
  risk?: { percent: number; level: string | null };
}

export interface ForecastResultView {
  industryCode: string | null;
  title: string; // "상권 · 업종"
  forecastLabel: string | null; // "2026년 1분기 최신 예측 (기준 데이터: 2025년 4분기)"
  predictedSales: string | null; // "2,540,467,200" (원 단위 콤마)
  peerAverage: string | null; // "8,597,382" 주변 상권 평균. null 이면 주변 상권 데이터가 없다
  combinationCount: number;
  totalScore: number | null; // 총점. null 이면 준비 중
  headline: string;
  description: string;
  scoreItems: ScoreItem[];
  dataQuarterLabel: string; // 정보판 하단 기준 분기
  infoPanel?: InfoPanel;
  referenceSales?: ReferenceSales;
  charts: DetailCharts; // 아래로 보여 주는 그래프·표 (상세 값이 없으면 빈 값)
}

// 차트 한 칸. value 는 비중(%)이다.
export interface ChartItem {
  label: string;
  value: number;
}

// 분기별 개업·폐업 점포 수
export interface TrendPoint {
  quarter: string;
  open: number;
  close: number;
}

// 같은 구·업종 평균과 비교
export interface CompareRow {
  label: string;
  mine: string;
  average: string;
  note?: string; // 예: "평균보다 12% 높음"
  mineValue: number; // 비교 막대 길이에 쓰는 원래 숫자
  averageValue: number;
}

export interface ResultStat {
  label: string;
  value: string;
  note?: string;
}

export interface DetailCharts {
  competition?: ResultStat[];
  salesByWeekday?: ChartItem[];
  salesByHour?: ChartItem[];
  customerByAge?: ChartItem[];
  customerByGender?: ChartItem[];
  footTraffic?: { byAge?: ChartItem[]; byHour?: ChartItem[]; byWeekday?: ChartItem[] };
  openCloseTrend?: TrendPoint[];
  risks: string[];
  improvements: string[];
}
