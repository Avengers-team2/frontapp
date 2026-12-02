// POST /analyses/{input_id}/run 응답 (body.data). 키 이름은 서버가 준 한글 그대로 쓴다.
// 예측은 미리 계산된 예측표를 조회한 값이다. 점수·추정 매출·주변 평균은 프론트에서 계산하지 않는다.

// 항목별 점수 한 줄. score 가 null 이면 근거 대신 사유(reason)가 올 수 있다.
export interface AnalysisItemScore {
  항목: string;
  점수: number | null; // 0~100
  근거: string | null;
  사유: string | null;
}

export interface AnalysisRunResult {
  상태: "정상" | "데이터 없음";
  상권_코드: number;
  업종_묶음: string | null;
  예측_분기: string | null; // "2026년 1분기"
  기준_데이터: string | null; // "2025년 4분기"
  예측_매출_합계: number | null; // 원
  주변_평균: number | null; // 원. null 이면 주변 상권 데이터가 없다
  선택_조합_수: number;
  점수: number | null; // 총점. 아직 기준이 없어 null
  항목별_점수?: AnalysisItemScore[];
}
