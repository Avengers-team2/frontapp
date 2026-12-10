// [Hero] 점수 카드에서 돌아가며 보여줄 지역 (예시 데이터)
const GOOD = "#5ef0dc";   // 좋음
const MID = "#ffb547";    // 보통
export const BAD = "#ff8a6b";    // 주의

// [Hero] 수치가 변동하는 하단바
export const heroSpots = [
    {
        spot: "강남 신사동 가로수길",
        score: 73,
        verdict: "검토 필요",
        items: [
            { label: "폐업 위험", status: "보통", value: 55, color: MID },
            { label: "임대료", status: "상승 중", value: 70, color: BAD },
            { label: "경쟁", status: "치열", value: 80, color: BAD },
            { label: "지원사업", status: "3건 가능", value: 60, color: GOOD },
        ],
        stats: [
            { label: "유동인구", value: 39700, unit: "명/일" },
            { label: "동종 점포", value: 41, unit: "곳" },
            { label: "1년 폐업", value: 12, unit: "곳" },
            { label: "임대료 추이", value: 6.8, unit: "%", decimals: 1, signed: true },
            { label: "지원사업", value: 3, unit: "건" },
        ],
    },
    {
        spot: "마포 연남동 동진시장",
        score: 81,
        verdict: "추천",
        items: [
            { label: "폐업 위험", status: "낮음", value: 30, color: GOOD },
            { label: "임대료", status: "보통", value: 50, color: MID },
            { label: "경쟁", status: "보통", value: 55, color: MID },
            { label: "지원사업", status: "5건 가능", value: 85, color: GOOD },
        ],
        stats: [
            { label: "유동인구", value: 52300, unit: "명/일" },
            { label: "동종 점포", value: 28, unit: "곳" },
            { label: "1년 폐업", value: 6, unit: "곳" },
            { label: "임대료 추이", value: 3.2, unit: "%", decimals: 1, signed: true },
            { label: "지원사업", value: 5, unit: "건" },
        ],
    },
    {
        spot: "성동 성수동 연무장길",
        score: 64,
        verdict: "주의",
        items: [
            { label: "폐업 위험", status: "높음", value: 78, color: BAD },
            { label: "임대료", status: "급상승", value: 90, color: BAD },
            { label: "경쟁", status: "치열", value: 85, color: BAD },
            { label: "지원사업", status: "2건 가능", value: 40, color: GOOD },
        ],
        stats: [
            { label: "유동인구", value: 61800, unit: "명/일" },
            { label: "동종 점포", value: 57, unit: "곳" },
            { label: "1년 폐업", value: 19, unit: "곳" },
            { label: "임대료 추이", value: 11.4, unit: "%", decimals: 1, signed: true },
            { label: "지원사업", value: 2, unit: "건" },
        ],
    },
];

// [TargetRoller] 움직이는 텍스트
export const targetItems = [
    { label: "첫 가게 자리를 찾는 예비 창업자", icon: "/assets/icons/about_icon1.svg" },
    { label: "사업계획서를 점검받고 싶은 분", icon: "/assets/icons/about_icon3.svg" },
    { label: "받을 수 있는 지원사업이 궁금한 분", icon: "/assets/icons/about_icon4.svg" },
    { label: "우리 동네 상권이 궁금한 분", icon: "/assets/icons/about_icon2.svg" },
    { label: "창업 정보를 나누고 싶은 분", icon: "/assets/icons/about_icon1.svg" },
];

// [Analysis] 체크 리스트
export const analysisPoints = [
    "반경 300m 안에 담긴 상권의 모든 데이터",
    "점수 근거 · 폐업률 · 임대료 위험 한눈에",
    "경쟁 · 고객 · 매출 탭으로 한 화면 비교",
];

// [Analysis Input] 체크 리스트 + 칩
export const inputPoints = [
    "몇 가지 조건만으로 창업에 필요한 핵심 지표를 확인",
    "창업 예산에 따른 손익분기점 분석",
    "내 창업 조건에 맞는 지원사업 추천",
];

// [Situation] 상황별 카드
export const situations = [
    {
        tag: "자리 찾는 중",
        tagColor: "#2bb3a3",
        title: "이 자리, 계약해도 될까?",
        points: ["상권 점수와 그 이유", "예상 매출 · 주 고객층", "여러 상권 한 번에 비교"],
        image: "/assets/icons/situation-store.svg",
    },
    {
        tag: "계획 세우는 중",
        tagColor: "#2d5fae",
        title: "내 계획, 숫자가 맞을까?",
        points: ["6개 항목 점수와 보완점", "재무 수치 검산", "상권 데이터와 비교"],
        image: "/assets/icons/situation-panel.svg",
    },
    {
        tag: "자금 준비 중",
        tagColor: "#b7791f",
        title: "받을 수 있는 지원은?",
        points: ["내 조건에 맞는 지원사업", "신청 가능 여부 확인", "분석 결과에서 바로 연결"],
        image: "/assets/icons/situation-scale.svg",
    },
];

// [Report] 체크 리스트
export const reportPoints = [
    "사업 계획의 주요 항목을 데이터와 비교해요",
    "상권 데이터 기반으로 입지와 경쟁력 진단",
    "부족한 부분을 찾아 맞춤형 개선 방향 제안",
];

export const supportCards = [
    {
        status: "신청 가능",
        badgeBg: "#5ef0dc",
        badgeColor: "#06231f",
        title: "예비창업자 사업화 지원",
        tags: ["자부담", "중복 수혜 제한"],
    },
    {
        status: "불가",
        badgeBg: "rgba(255,255,255,0.14)",
        badgeColor: "#e8eef6",
        title: "청년 창업 공간 입주",
        tags: ["연령 제한"],
    },
    {
        status: "조건부",
        badgeBg: "#f7c46c",
        badgeColor: "#3a2400",
        title: "소상공인 창업 자금",
        tags: ["사업자 등록 후"],
    },
];

