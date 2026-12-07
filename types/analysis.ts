// POST /analyses/{input_id}/run 응답 (body.data). 키 이름은 서버가 준 한글 그대로 쓴다.
// 예측은 미리 계산된 예측표를 조회한 값이다. 점수·추정 매출·주변 평균은 프론트에서 계산하지 않는다.

// 항목별 점수 한 줄. score 가 null 이면 근거 대신 사유(reason)가 올 수 있다.
export interface AnalysisItemScore {
  항목: string;
  점수: number | null; // 0~100
  근거: string | null;
  사유: string | null;
}

export interface SubstituteArea {
  선택_상권_코드: string;
  계산_상권_코드: string;
  계산_상권_이름: string | null;
  계산_상권_중심: { lat: number; lng: number } | null; // 지도를 옮길 위치
  폴리곤_API: string; // 계산 상권 폴리곤 (/analyses/areas/{코드}/polygon)
  범위: string;
  거리_km: number;
  설명: string | null;
}

export interface AnalysisRunResult {
  상태: "정상" | "데이터 없음";
  상권_코드: number;
  업종_묶음: string | null;
  예측_분기: string | null; // "2026년 1분기"
  기준_데이터: string | null; // "2025년 4분기"
  예측_매출_합계: number | null; // 원
  주변_평균: number | null; // 원. 지금은 화면에 쓰지 않는다
  예측_매출_설명?: string | null;
  기준_분기_실제_매출?: number | null; // 원. 같은 업종 실제 매출 (기준 분기 = 최근 3개월)
  기준_분기_실제_매출_설명?: string | null;
  대체_상권?: SubstituteArea | null; // 선택한 상권에 데이터가 없을 때 대신 계산한 상권
  서울_평균_매출?: { 금액: number | null; 설명: string | null } | null; // 상태가 "데이터 없음"일 때 예측 자리에 보여 준다
  서울_상위?: { 순위: number; 전체: number; 상위_퍼센트: number; 설명: string } | null;
  선택_조합_수: number;
  점수: number | null; // 총점. 아직 기준이 없어 null
  항목별_점수?: AnalysisItemScore[];
  analysis_result_detail?: AnalysisResultDetail | null; // 차트용 상세 값 (그래프·표를 그린다)
  // 정보판 (예전 응답 키 그대로). 응답에 없으면 정보판을 숨긴다
  info_panel?: InfoPanel | null;
  reference_sales?: ReferenceSales | null;
}

export interface ReferenceSales {
  median: number | null; // 분기 매출 합계 중앙값 (원)
  low: number | null; // 25% 지점
  high: number | null; // 75% 지점
  count: number;
  basis: string; // "유동인구 등이 비슷한 상권 N곳의 같은 업종 현재 매출(당월 매출 기준) 중앙값과 25~75% 범위"
}

export interface NameShare {
  name: string;
  share: number; // 0~1
}

export interface AreaProfile {
  areaName: string | null;
  areaType: string | null; // 발달상권 · 골목상권 · 전통시장 · 관광특구
  changeIndicator: { code: string; name: string | null; meaning: string | null } | null;
  floatingPopulation: {
    total: number | null;
    topAgeGroup: NameShare | null;
    busiestTimeBand: NameShare | null;
    weekendShare: number | null; // 0~1
  } | null;
  operatingMonthsAvg: number | null; // 평균 운영 영업 개월
  closedMonthsAvg: number | null; // 평균 폐업 영업 개월
  industryCountInArea: number;
  storeCountInArea: number | null;
}

export interface OtherIndustryItem {
  industryCode: string;
  industryName: string | null;
  sales: number | null;
  storeCount: number | null;
  closeRate: number | null; // % 단위 숫자 (4.2 = 4.2%)
}

export interface SimilarAreaItem {
  areaCode: string;
  areaName: string | null;
  sales: number | null;
  storeCount: number | null;
  closeRate: number | null;
  openRate?: number | null; // 점포 수 기준일 때만
  floatingPopulation: number | null;
}

export interface SimilarAreas {
  summary: {
    basis: "sales" | "storeCount";
    count: number;
    closeRateAvg: number | null;
    storeCountMedian: number | null;
    // 매출 기준일 때
    topCustomerAge?: NameShare | null;
    topSalesTimeBand?: NameShare | null;
    femaleShare?: number | null;
    // 점포 수 기준일 때
    openRateAvg?: number | null;
    franchiseShare?: number | null;
  };
  top5: SimilarAreaItem[];
}

export interface InfoPanel {
  industryName?: string | null;
  areaProfile?: AreaProfile | null;
  otherIndustries?: { basis: "sales" | "storeCount"; items: OtherIndustryItem[] } | null;
  similarAreas?: SimilarAreas | null;
}

// GET /analyses/{input_id}/result 의 analysis_result_detail 형태

export interface AnalysisResultDetail {
  industry_code?: string;
  current_sales?: number; // 상권 전체 최근 분기 매출 (원)
  current_sales_age?: number; // 선택한 연령 기준 현재 매출 (원). 예측 매출과 나란히 보여 준다
  prediction_basis?: string; // 예측 기준 설명. 예: "선택한 연령 기준"
  sales_change_rate?: number; // 예측 매출 vs current_sales_age 변화율 (-0.15 = -15%). 예측 카드 안에서만 쓴다
  closure_probability?: number; // 폐업 확률 (0.0097 = 0.97%)
  horizon?: number;
  store_count?: number;
  similar_store_count?: number;
  scoring_user?: {
    target_age?: Record<string, number>; // {"20": 0.5, "30": 0.5}
    hours?: [number, number][]; // [[11, 24], [0, 2]]
  };

  scoring_version?: string;
  // normal: 점수 화면 / noData: 점수 대신 "?"와 정보판. 없으면(옛 결과) normal 로 본다
  // (존재하지 않는 상권·업종이면 invalidInput 인데, 이 경우 서버가 400 으로 응답해서 여기 오지 않는다)
  estimate_type?: "normal" | "noData";
  reliability?: string | null; // "높음" | "보통" | "낮음" 등 결과 신뢰도 (noData 면 null)
  data_not_latest?: boolean; // true 면 최신 분기 데이터가 아님
  // 항목별 점수와 근거 문장. 입력하지 않은 항목은 score 가 null 이고 reason 에 사유가 올 수 있다
  // closure 는 risk_percent(폐업 위험도 %, 97.5 = 97.5%)를 함께 준다. 화면에서는 점수 대신 이 값을 쓴다.
  indicators?: Record<string, { score: number | null; detail: string | null; reason: string | null; risk_percent?: number }>;
  risks?: string[]; // 위험 요인 문장 (비어 있으면 섹션 숨김)
  improvements?: string[]; // 개선 방향 문장 (비어 있으면 섹션 숨김)

  // ── noData 일 때만 ──
  no_data_reason?: string | null; // "noRecord" | "unsupportedIndustry" | "areaWithoutSales" (여러 개면 쉼표로 이어짐)
  data_notice?: string | null; // 상단 안내 배너 문구
  reference_sales?: ReferenceSales | null; // 비슷한 상권의 같은 업종 매출 (이 상권의 예측이 아님)
  info_panel?: InfoPanel | null;

  // ── 차트용 값. Record 는 { 라벨: 값 } 형태 ──
  // Record 는 { 라벨: 값 } 형태. 값은 비율이든 금액이든 상관없이 화면에서 합계 대비 비중(%)으로 바꾼다.
  sales_by_weekday?: Record<string, number>; // 요일별 매출 { "월": ..., "화": ... }
  sales_by_hour?: Record<string, number>; // 시간대별 매출 { "06~11": ..., "11~14": ... }
  customer_by_age?: Record<string, number>; // 연령대별 손님 { "20": ..., "30": ... }
  customer_by_gender?: Record<string, number>; // 성별 손님 { "여": ..., "남": ... }
  foot_traffic?: {
    age?: Record<string, number>;
    hour?: Record<string, number>;
    weekday?: Record<string, number>;
  };
  open_close_trend?: { quarter: string; open: number; close: number }[]; // 최근 4분기
  compare_average?: { label: string; mine: number; average: number; unit?: string }[];
  rank_percent?: number; // 이 업종 점수 상위 N% (12 = 상위 12%)
}
