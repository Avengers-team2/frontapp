export type AnalysisFormValues = {
    areaCode: string; // 상권 코드 (숫자 문자열). 서버에는 정수로 보낸다
    areaName: string;
    industryCode: string; // 업종 소분류 코드 (예: "CS300009")
    industryName: string;
    depositMin: number; // 예산 최소 (만원). 선택 항목, 계산에는 쓰지 않고 값만 보낸다
    depositMax: number; // 예산 최대 (만원)
    storeSize: string; // "소" | "중" | "대" | "" (고르지 않음)
    operatingTimes: string[]; // "새벽" | "오전" | "오후" | "저녁". 비우면 4구간 전체
    operatingDays: string[]; // "월" ~ "일". 비우면 미정 (7일 전체로 계산)
    targetAges: string[]; // "청년" | "중년" | "장년" 또는 ["상관없음"]. 비우면 상관없음
    targetGenders: string[]; // 하나만. "남성" | "여성" | "상관없음"
    businessStatus: string; // 분석 목적 (자유 입력, 계산에는 쓰지 않는다)
    isFranchise: string; // "예" | "아니오" (기본 아니오)
};

export const DEFAULT_VALUES: AnalysisFormValues = {
    areaCode: "",
    areaName: "",
    industryCode: "",
    industryName: "",
    depositMin: 0,
    depositMax: 0,
    storeSize: "",
    operatingTimes: [],
    operatingDays: [],
    targetAges: [],
    targetGenders: [],
    businessStatus: "",
    isFranchise: "아니오", // "예" | "아니오" 둘 중 하나. 기본은 아니오
};

// 업종 상태 문구. 데이터가 없는 업종은 고를 수 없다
export const INDUSTRY_STATUS_TEXT = {
    analyzed: { short: "분석 가능", full: "예측 분석 가능" },
    noRecord: { short: "데이터 없음", full: "이 상권은 이 업종의 분석 데이터가 없습니다" },
} as const;

// 결과 화면의 "조건 수정"으로 돌아올 때 입력값을 되살리기 위한 sessionStorage 키
export const FORM_DRAFT_KEY = "analysis:form-draft"; // 마지막으로 제출한 입력값
export const FORM_RESTORE_KEY = "analysis:form-restore"; // 있으면 다음 입력 화면 진입 때 draft 를 채운다

// 필수 항목: 상권, 업종, 예산 최대, 타깃 성별. 나머지는 비워도 보낼 수 있다.
export const SECTIONS = [
    { id: "status", label: "분석 목적", required: false },
    { id: "area", label: "희망 지역", required: true },
    { id: "industry", label: "업종", required: true },
    { id: "franchise", label: "프랜차이즈 여부", required: false },
    { id: "budget", label: "창업 예산", required: true },
    { id: "size", label: "매장 규모", required: false },
    { id: "time", label: "운영 시간", required: false },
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
export const TARGET_AGE_OPTIONS = [...TARGET_AGES, "상관없음"];
export const TARGET_AGE_RANGES = "청년 10~30대 · 중년 40~50대 · 장년 60대 이상";
export const TARGET_GENDERS = ["남성", "여성", "상관없음"];
export const FRANCHISE_OPTIONS = ["예", "아니오"];
// 분석 목적 선택지 (버튼 두 개). 고르지 않으면 "" 로 보낸다
export const BUSINESS_STATUSES = ["창업 예정", "운영 중"];

// 업종 소분류 63개를 11개 묶음으로 나눈 목록 (서버에는 code 를 보낸다). 상권과 상관없이 모두 고를 수 있다.
export const INDUSTRY_GROUPS: { name: string; items: { code: string; name: string }[] }[] = [
    { name: "음식", items: [
        { code: "CS100001", name: "한식음식점" }, { code: "CS100002", name: "중식음식점" }, { code: "CS100003", name: "일식음식점" },
        { code: "CS100004", name: "양식음식점" }, { code: "CS100005", name: "제과점" }, { code: "CS100006", name: "패스트푸드점" },
        { code: "CS100007", name: "치킨전문점" }, { code: "CS100008", name: "분식전문점" }, { code: "CS100009", name: "호프-간이주점" },
        { code: "CS100010", name: "커피-음료" },
    ] },
    { name: "교육", items: [
        { code: "CS200001", name: "일반교습학원" }, { code: "CS200002", name: "외국어학원" }, { code: "CS200003", name: "예술학원" },
        { code: "CS200005", name: "스포츠 강습" },
    ] },
    { name: "보건", items: [
        { code: "CS200006", name: "일반의원" }, { code: "CS200007", name: "치과의원" }, { code: "CS200008", name: "한의원" },
    ] },
    { name: "여가오락", items: [
        { code: "CS200016", name: "당구장" }, { code: "CS200017", name: "골프연습장" }, { code: "CS200019", name: "PC방" },
        { code: "CS200024", name: "스포츠클럽" }, { code: "CS200037", name: "노래방" },
    ] },
    { name: "생활서비스", items: [
        { code: "CS200025", name: "자동차수리" }, { code: "CS200026", name: "자동차미용" }, { code: "CS200028", name: "미용실" },
        { code: "CS200029", name: "네일숍" }, { code: "CS200030", name: "피부관리실" }, { code: "CS200031", name: "세탁소" },
        { code: "CS200032", name: "가전제품수리" },
    ] },
    { name: "숙박부동산", items: [
        { code: "CS200033", name: "부동산중개업" }, { code: "CS200034", name: "여관" }, { code: "CS200036", name: "고시원" },
    ] },
    { name: "식료품편의점", items: [
        { code: "CS300001", name: "슈퍼마켓" }, { code: "CS300002", name: "편의점" }, { code: "CS300006", name: "미곡판매" },
        { code: "CS300007", name: "육류판매" }, { code: "CS300008", name: "수산물판매" }, { code: "CS300009", name: "청과상" },
        { code: "CS300010", name: "반찬가게" },
    ] },
    { name: "의류잡화", items: [
        { code: "CS300011", name: "일반의류" }, { code: "CS300014", name: "신발" }, { code: "CS300015", name: "가방" },
        { code: "CS300016", name: "안경" }, { code: "CS300017", name: "시계및귀금속" },
    ] },
    { name: "전자건강미용", items: [
        { code: "CS300003", name: "컴퓨터및주변장치판매" }, { code: "CS300004", name: "핸드폰" }, { code: "CS300032", name: "가전제품" },
        { code: "CS300018", name: "의약품" }, { code: "CS300019", name: "의료기기" }, { code: "CS300022", name: "화장품" },
    ] },
    { name: "생활취미", items: [
        { code: "CS300020", name: "서적" }, { code: "CS300021", name: "문구" }, { code: "CS300024", name: "운동/경기용품" },
        { code: "CS300026", name: "완구" }, { code: "CS300025", name: "자전거 및 기타운송장비" }, { code: "CS300028", name: "화초" },
        { code: "CS300029", name: "애완동물" }, { code: "CS300043", name: "전자상거래업" },
    ] },
    { name: "생활주거", items: [
        { code: "CS300031", name: "가구" }, { code: "CS300033", name: "철물점" }, { code: "CS300035", name: "인테리어" },
        { code: "CS300036", name: "조명용품" }, { code: "CS300027", name: "섬유제품" },
    ] },
];
