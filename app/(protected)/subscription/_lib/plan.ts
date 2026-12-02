export const PLAN = {
    name: "StartFit Premium",
    label: "Premium",
    desc: "기획서를 AI로 검토하고 보고서로 받아보세요.",
    price: 4990,
    features: [
        { text: "무료 기능 전체", strong: false },
        { text: "기획서 AI 검토 · 6개 항목 채점", strong: true },
        { text: "항목별 근거와 보완점 제안", strong: true },
        { text: "검토 보고서 PDF 내려받기", strong: true },
        { text: "검토 이력 보관 · 다시 내려받기", strong: true },
    ],
};

export const METHODS = [
    { id: "card", label: "신용 · 체크카드" },
    { id: "kakaopay", label: "카카오페이" },
    { id: "naverpay", label: "네이버페이" },
    { id: "tosspay", label: "토스페이" },
] as const;

export type MethodId = (typeof METHODS)[number]["id"];

export const formatWon = (n: number) => `₩ ${n.toLocaleString("ko-KR")}`;

export const getMethodLabel = (id?: string) =>
    METHODS.find((m) => m.id === id)?.label ?? METHODS[0].label;
