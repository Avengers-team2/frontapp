export type AnalysisFormValues = {
    areaCode: string; // 상권 코드 (숫자 문자열). 서버에는 정수로 보낸다
    areaName: string;
    industryCode: string; // 업종 소분류 코드 (예: "CS300009")
    industryName: string;
    depositMin: number; // 예산 최소 (만원). 선택 항목, 계산에는 쓰지 않고 값만 보낸다
    depositMax: number; // 예산 최대 (만원)
    budgetTouched: boolean;
    storeSize: string; // "소" | "중" | "대" | "" (고르지 않음)
    operatingTimes: string[]; // "새벽" | "오전" | "오후" | "저녁". 비우면 4구간 전체
    operatingDays: string[]; // "월" ~ "일". 비우면 미정 (7일 전체로 계산)
    targetAges: string[]; // "청년" | "중년" | "장년" 또는 ["상관없음"]. 비우면 상관없음
    targetGenders: string[]; // 하나만. "남성" | "여성" | "상관없음"
    businessStatus: string; // 분석 목적 (자유 입력, 계산에는 쓰지 않는다)
};

export const DEFAULT_VALUES: AnalysisFormValues = {
    areaCode: "",
    areaName: "",
    industryCode: "",
    industryName: "",
    depositMin: 0,
    depositMax: 10000, // 기본 1억 (만원 단위)
    budgetTouched: false,
    storeSize: "",
    operatingTimes: [],
    operatingDays: [],
    targetAges: [],
    targetGenders: [],
    businessStatus: "",
};

// 결과 화면의 "조건 수정"으로 돌아올 때 입력값을 되살리기 위한 sessionStorage 키
export const FORM_DRAFT_KEY = "analysis:form-draft"; // 마지막으로 제출한 입력값
export const FORM_RESTORE_KEY = "analysis:form-restore"; // 있으면 다음 입력 화면 진입 때 draft 를 채운다
export const FORM_RECENT_KEY = "analysis:recent";
// 한 번에 만든 분석들 (결과 화면에서 탭으로 보여 준다)
export const FORM_BATCH_KEY = "analysis:batch";
export interface AnalysisBatchItem {
    id: string;
    areaCode: string;
    areaName: string;
    industryName: string;
    industryCode: string;
}

// 필수 항목: 전부 (상권, 업종, 예산, 매장 규모, 운영 시간, 타깃 고객층)
export const SECTIONS = [
    { id: "area", label: "희망 지역", required: true },
    { id: "industry", label: "업종", required: true },
    { id: "budget", label: "창업 예산", required: true },
    { id: "size", label: "매장 규모", required: true },
    { id: "time", label: "운영 시간", required: true },
    { id: "target", label: "주요 타깃 고객층", required: true },
] as const;

export const MAX_ANALYSES = 3;
export const BUDGET_MAX = 30000;

// 매장 규모 (서버 값 그대로)
export const STORE_SIZES = [
    { value: "소", label: "소", desc: "20 ~ 40㎡", box: "size-7" },
    { value: "중", label: "중", desc: "40 ~ 66㎡", box: "size-10" },
    { value: "대", label: "대", desc: "66㎡ 이상", box: "size-12" },
];

// 영업 시간대 (서버 값). 구간 설명은 화면 안내 문구로 따로 보여 준다
export const OPERATING_TIMES = ["새벽", "오전", "오후", "저녁"];
export const OPERATING_TIME_RANGES = "새벽 00~06시 · 오전 06~11시 · 오후 11~17시 · 저녁 17~24시";
export const OPERATING_DAYS = ["월", "화", "수", "목", "금", "토", "일"];

// 타깃 연령대 (서버 값). "상관없음"은 다른 연령과 함께 고를 수 없다
export const TARGET_AGES = ["청년", "중년", "장년"];
export const TARGET_AGE_OPTIONS = ["상관없음", ...TARGET_AGES]; // 맨 앞은 전체(상관없음)
export const TARGET_AGE_RANGES = "청년 10~30대 · 중년 40~50대 · 장년 60대 이상";
export const TARGET_GENDERS = ["상관없음", "남성", "여성"]; // 맨 앞은 전체(상관없음)
export const FRANCHISE_OPTIONS = ["예", "아니오"];
// 분석 목적 선택지 (버튼 두 개). 고르지 않으면 "" 로 보낸다
export const BUSINESS_STATUSES = ["창업 예정", "운영 중"];

// 업종 3단 트리 (대분류 › 중분류 › 소분류). 소분류 이름에 맞는 ML 업종 소분류 코드(63개 중 하나)를 보낸다.
// 이름으로 짝지은 값이라 확인이 필요하다. 맞는 코드가 없는 소분류는 목록에서 뺐다.
export const INDUSTRY_TREE: Record<string, Record<string, Record<string, string>>> = {
    외식업: {
        한식: { "백반 · 한정식": "CS100001", "고기 · 구이": "CS100001", "국밥 · 탕": "CS100001", 분식: "CS100008" },
        중식: { 중식당: "CS100002" },
        일식: { "초밥 · 회": "CS100003", "라멘 · 돈카츠": "CS100003" },
        양식: { "파스타 · 스테이크": "CS100004", 브런치: "CS100004" },
        분식: { "김밥 · 떡볶이": "CS100008" },
        "카페 · 디저트": { "커피 전문점": "CS100010", "디저트 카페": "CS100005", 베이커리: "CS100005", "차 · 음료 전문점": "CS100010" },
        주점: { "호프 · 맥주": "CS100009", 이자카야: "CS100009" },
        패스트푸드: { 버거: "CS100006", 피자: "CS100006", 치킨: "CS100007" },
    },
    도소매업: {
        "편의점 · 마트": { 편의점: "CS300002", 슈퍼마켓: "CS300001" },
        식료품: { 반찬가게: "CS300010", 청과상: "CS300009", 정육점: "CS300007", 수산물: "CS300008", "쌀 · 잡곡": "CS300006" },
        "의류 · 잡화": { 의류: "CS300011", 신발: "CS300014", 가방: "CS300015", 안경: "CS300016", "시계 · 귀금속": "CS300017" },
        "뷰티 · 건강": { 화장품: "CS300022", 약국: "CS300018", 의료기기: "CS300019" },
        "생활 · 취미": { 문구: "CS300021", 서점: "CS300020", 완구: "CS300026", 운동용품: "CS300024", 꽃집: "CS300028", 반려동물용품: "CS300029" },
        "가전 · 디지털": { 휴대폰: "CS300004", "컴퓨터 · 주변기기": "CS300003", 가전제품: "CS300032" },
        "가구 · 인테리어": { 가구: "CS300031", 인테리어: "CS300035", 조명: "CS300036", 철물점: "CS300033", "침구 · 섬유": "CS300027" },
        "자동차 · 운송": { 자전거: "CS300025" },
    },
    서비스업: {
        미용: { 미용실: "CS200028", 네일숍: "CS200029", 피부관리: "CS200030" },
        세탁: { 세탁소: "CS200031" },
        교육: { "입시 · 보습학원": "CS200001", 외국어학원: "CS200002", "음악 · 미술학원": "CS200003" },
        "운동 · 레저": { "스포츠 강습": "CS200005", 골프연습장: "CS200017", 당구장: "CS200016" },
        오락: { PC방: "CS200019", 노래방: "CS200037" },
        의료: { 일반의원: "CS200006", 치과: "CS200007", 한의원: "CS200008" },
        "생활 서비스": { 부동산중개: "CS200033", "가전 수리": "CS200032" },
        자동차: { "자동차 정비": "CS200025", "세차 · 광택": "CS200026" },
        숙박: { 모텔: "CS200034", 고시원: "CS200036" },
    },
};
