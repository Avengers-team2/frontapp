// 분석 결과 화면. 백엔드 응답(types/analysis.ts 의 AnalysisRunResult)을 화면용 형태로 바꿔 넣는다.

export type AnalysisStepStatus = "done" | "running" | "waiting";

export interface AnalysisStep {
  id: string;
  title: string;
  description: string;
  status: AnalysisStepStatus;
}

// 항목별 점수 카드 한 장. score 가 null 이면 점수 자리에 reason 을 보여 준다.
export interface ItemScoreCard {
  name: string;
  score: string | null; // "99.9" (소수 첫째 자리). null 이면 점수 없음
  basis: string | null; // 근거 문장
  reason: string | null; // 점수가 없을 때 사유 문장
}

export interface ForecastResultView {
  industryCode: string | null; // 점포 조회에 쓴다 (화면 URL 로 넘어온 값)
  title: string; // "상권 · 업종"
  forecastLabel: string | null; // "2026년 1분기 최신 예측 (기준 데이터: 2025년 4분기)"
  predictedSales: string | null; // "2,540,467,200원"
  peerAverage: string | null; // "8,597,382원". null 이면 주변 상권 데이터가 없다
  combinationCount: number; // 선택 조합 수
  totalScore: number | null; // 총점. null 이면 "준비 중"
  itemScores: ItemScoreCard[];
}
