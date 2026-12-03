// 상권 분석 비교 탭 데이터 (5개 그룹 · 항목별 판정)
// 백엔드 areaComparison 을 화면용으로 바꾸고, 백엔드가 주지 않은 항목은 "데이터 없음"으로 채운다.

export type CompareGroup = "LOCATION" | "CUSTOMER" | "TIME" | "MONEY" | "COMPETITION";
export type CompareVerdict = "MATCH" | "DIFF" | "BIG_DIFF" | "MISSING_IN_PLAN" | "NO_DATA";

export type CompareRow = {
    group: CompareGroup;
    key: string;
    label: string;
    analysisValue: string | null; // 상권 분석 쪽 값 (없으면 null = 데이터 없음)
    analysisNote: string | null;
    planValue: string | null;     // 기획서 쪽 값 (못 찾으면 null)
    planNote: string | null;
    verdict: CompareVerdict;
    analysisNumber: number | null; // 숫자 항목 막대 비교용
    planNumber: number | null;
    unit: string | null;           // "원" · "만 원" · "곳"
    diffRate: number | null;       // 기획서 ÷ 상권 평균 − 1 (%). 52 = 상권 평균보다 52% 높음
};

export type CompareInsight = { title: string; text: string };
export type AreaComparison = {
    rows: CompareRow[];
    insight: CompareInsight | null;
};

export const GROUPS: { id: CompareGroup; title: string; hint: string }[] = [
    { id: "LOCATION", title: "입지 조건", hint: "지역 · 업종이 같아야 비교할 수 있어요" },
    { id: "CUSTOMER", title: "고객", hint: "기획서 타깃 고객과 비교해요" },
    { id: "TIME", title: "시간", hint: "기획서 영업시간 · 휴무일과 비교해요" },
    { id: "MONEY", title: "돈", hint: "기획서 예상 매출 · 임대료 · 객단가와 비교해요" },
    { id: "COMPETITION", title: "경쟁 · 안정성", hint: "기획서 경쟁 분석 · 창업 형태 · 리스크 대응과 비교해요" },
];

// 비교 항목 정의: 표에 나오는 순서 그대로. 백엔드에 없는 항목도 여기서 행으로 만든다.
const ROW_DEFS: { group: CompareGroup; key: string; label: string; bar?: boolean }[] = [
    { group: "LOCATION", key: "region", label: "지역 (구 · 동)" },
    { group: "LOCATION", key: "industry", label: "업종" },
    { group: "CUSTOMER", key: "mainAge", label: "주 연령대" },
    { group: "CUSTOMER", key: "genderShare", label: "성별 매출 비중" },
    { group: "CUSTOMER", key: "workResident", label: "직장 · 거주 인구 비율" },
    { group: "TIME", key: "peakTime", label: "피크 시간대" },
    { group: "TIME", key: "topWeekday", label: "매출 높은 요일" },
    { group: "MONEY", key: "avgMonthlySales", label: "동일 업종 평균 월매출", bar: true },
    { group: "MONEY", key: "avgRent", label: "평균 임대료", bar: true },
    { group: "MONEY", key: "avgTicket", label: "객단가", bar: true },
    { group: "COMPETITION", key: "sameStoreCount", label: "반경 내 동종 점포 수", bar: true },
    { group: "COMPETITION", key: "franchiseShare", label: "프랜차이즈 비중" },
    { group: "COMPETITION", key: "openCloseRate", label: "개업률 · 폐업률" },
];

const BAR_KEYS = new Set(ROW_DEFS.filter((d) => d.bar).map((d) => d.key));
export const hasBar = (row: CompareRow) =>
    BAR_KEYS.has(row.key) && row.analysisNumber !== null && row.planNumber !== null;

// ─────────────────────────────────────────
// 판정 (백엔드가 verdict 를 주지 않을 때만 프론트에서 계산)
//  ±20% 이내 일치 / ±20~50% 차이 / ±50% 초과 큰 차이
//  상권 값 없음 → 데이터 없음, 기획서 값 없음 → 기획서에 없음
// ─────────────────────────────────────────
export const MATCH_LIMIT = 20;
export const BIG_LIMIT = 50;

export function calcDiffRate(analysis: number | null, plan: number | null): number | null {
    if (analysis === null || plan === null || analysis === 0) return null;
    return ((plan - analysis) / Math.abs(analysis)) * 100;
}

const squash = (s: string) => s.replace(/\s+/g, "");

export function judge(
    analysisValue: string | null,
    planValue: string | null,
    analysisNumber: number | null,
    planNumber: number | null,
): CompareVerdict {
    const hasAnalysis = analysisValue !== null || analysisNumber !== null;
    const hasPlan = planValue !== null || planNumber !== null;
    if (!hasAnalysis) return "NO_DATA";
    if (!hasPlan) return "MISSING_IN_PLAN";
    if (analysisNumber !== null && planNumber !== null) {
        if (analysisNumber === 0) return planNumber === 0 ? "MATCH" : "BIG_DIFF";
        const abs = Math.abs(calcDiffRate(analysisNumber, planNumber) ?? 0);
        if (abs <= MATCH_LIMIT) return "MATCH";
        return abs <= BIG_LIMIT ? "DIFF" : "BIG_DIFF";
    }
    // 글 항목은 서로 포함하면 일치로 본다 (예: "30~40대" ⊂ "30~40대 직장인")
    const a = squash(analysisValue ?? "");
    const p = squash(planValue ?? "");
    return a === p || p.includes(a) || a.includes(p) ? "MATCH" : "DIFF";
}

// 숫자 + 단위 ("4,200만 원")
export function formatNumber(n: number, unit: string | null) {
    return `${n.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}${unit ?? ""}`;
}

// 차이 비율 표기 ("+52%")
export function formatRate(rate: number | null) {
    if (rate === null) return null;
    const r = Math.round(rate);
    return `${r > 0 ? "+" : ""}${r}%`;
}

// ─────────────────────────────────────────
// 백엔드 areaComparison → 화면용
// ─────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

const GROUP_IDS = new Set<string>(GROUPS.map((g) => g.id));
const VERDICTS = new Set<string>(["MATCH", "DIFF", "BIG_DIFF", "MISSING_IN_PLAN", "NO_DATA"]);
const OLD_RESULT: Record<string, CompareVerdict> = { MATCH: "MATCH", DIFF: "DIFF", MISSING: "MISSING_IN_PLAN" };

const text = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
const num = (v: unknown): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
};

function toRow(def: { group: CompareGroup; key: string; label: string } | null, r: Raw): CompareRow | null {
    const group = def?.group ?? (GROUP_IDS.has(r.group) ? (r.group as CompareGroup) : r.group === "required" ? "LOCATION" : null);
    if (!group) return null; // 어느 그룹인지 모르는 행은 표에 둘 곳이 없다

    const analysisValue = text(r.analysisValue);
    const planValue = text(r.planValue);
    const analysisNumber = num(r.analysisNumber);
    const planNumber = num(r.planNumber);

    // 판정은 백엔드 값을 우선 쓰고, 없을 때만 계산한다 (예전 응답의 result: MISSING 도 받는다)
    const given = VERDICTS.has(r.verdict) ? (r.verdict as CompareVerdict) : OLD_RESULT[r.result];
    const verdict = given ?? judge(analysisValue, planValue, analysisNumber, planNumber);

    // diffRate: 백엔드 값 → 숫자로 계산 → 예전 diffText ("+52%") 순서
    const legacy = typeof r.diffText === "string" ? num(r.diffText.replace(/[+%\s]/g, "")) : null;
    const diffRate = num(r.diffRate) ?? calcDiffRate(analysisNumber, planNumber) ?? legacy;

    return {
        group,
        key: def?.key ?? String(r.key),
        label: def?.label ?? String(r.label ?? r.key),
        analysisValue,
        analysisNote: text(r.analysisNote),
        planValue,
        planNote: text(r.planNote),
        verdict,
        analysisNumber,
        planNumber,
        unit: text(r.unit),
        diffRate,
    };
}

const noData = (def: { group: CompareGroup; key: string; label: string }): CompareRow => ({
    ...def,
    analysisValue: null,
    analysisNote: null,
    planValue: null,
    planNote: null,
    verdict: "NO_DATA",
    analysisNumber: null,
    planNumber: null,
    unit: null,
    diffRate: null,
});

// 정의된 항목은 모두 행으로 만든다 (백엔드에 없으면 "데이터 없음"). 정의에 없는 행은 뒤에 붙인다.
export function normalizeComparison(o: Raw | null | undefined): AreaComparison | null {
    if (!o) return null;
    const raw = (o.rows ?? []) as Raw[];
    const byKey = new Map(raw.map((r) => [String(r.key), r]));

    const rows: CompareRow[] = ROW_DEFS.map((def) => {
        const r = byKey.get(def.key);
        return (r && toRow(def, r)) || noData(def);
    });
    const known = new Set(ROW_DEFS.map((d) => d.key));
    for (const r of raw) {
        if (known.has(String(r.key))) continue;
        const extra = toRow(null, r);
        if (extra) rows.push(extra);
    }
    return { rows, insight: o.insight ? { title: o.insight.title, text: o.insight.text } : null };
}

// ─────────────────────────────────────────
// 요약 계산
// ─────────────────────────────────────────
export const VERDICT_ORDER: CompareVerdict[] = ["MATCH", "DIFF", "BIG_DIFF", "MISSING_IN_PLAN", "NO_DATA"];
export const VERDICT_LABEL: Record<CompareVerdict, string> = {
    MATCH: "일치",
    DIFF: "차이",
    BIG_DIFF: "큰 차이",
    MISSING_IN_PLAN: "기획서에 없음",
    NO_DATA: "데이터 없음",
};

export function countVerdicts(rows: CompareRow[]): Record<CompareVerdict, number> {
    const out: Record<CompareVerdict, number> = { MATCH: 0, DIFF: 0, BIG_DIFF: 0, MISSING_IN_PLAN: 0, NO_DATA: 0 };
    for (const r of rows) out[r.verdict] += 1;
    return out;
}

// 탭 배지: 확인이 필요한 항목 수 (차이 · 큰 차이 · 기획서에 없음. 데이터 없음은 제외)
export const countNeedCheck = (cmp: AreaComparison | null) =>
    cmp ? cmp.rows.filter((r) => r.verdict === "DIFF" || r.verdict === "BIG_DIFF" || r.verdict === "MISSING_IN_PLAN").length : 0;

// ─────────────────────────────────────────
// 확인해 볼 차이 (큰 차이 → 차이 → 기획서에 없음, 최대 5개)
// ─────────────────────────────────────────
export type CheckItem = { key: string; verdict: CompareVerdict; title: string; fix: string };
const CHECK_ORDER: CompareVerdict[] = ["BIG_DIFF", "DIFF", "MISSING_IN_PLAN"];
const CHECK_MAX = 5;

// 항목별 고치는 방향 한 줄. up: 기획서가 상권보다 높을 때, down: 낮을 때
const FIX: Record<string, { up?: string; down?: string; diff: string; missing: string }> = {
    region: {
        diff: "기획서의 지역과 상권 분석 지역이 달라요. 같은 지역으로 맞추거나 그 지역으로 상권을 다시 분석해 보세요.",
        missing: "기획서에 창업 지역(구 · 동)을 분명히 적어 주세요.",
    },
    industry: {
        diff: "기획서 업종과 분석한 업종이 달라요. 업종을 맞추거나 그 업종으로 상권을 다시 분석해 보세요.",
        missing: "기획서에 업종(예: 중식당)을 분명히 적어 주세요.",
    },
    mainAge: {
        diff: "타깃 연령대를 상권의 주 연령대에 맞추거나, 지금 타깃을 끌어올 방법을 적어 주세요.",
        missing: "타깃 고객의 연령대를 적어 주세요. 상권의 주 연령대를 참고하면 좋아요.",
    },
    genderShare: {
        diff: "상권의 성별 매출 비중에 맞춰 메뉴 · 홍보 대상을 다시 잡아 보세요.",
        missing: "타깃 고객의 성별 구성을 적어 주세요.",
    },
    workResident: {
        diff: "직장인 중심인지 거주민 중심인지 상권 구성에 맞춰 고객 설명을 고쳐 주세요.",
        missing: "직장인 · 거주민 중 누구를 주로 노리는지 적어 주세요.",
    },
    peakTime: {
        diff: "영업시간을 상권의 피크 시간대가 포함되도록 조정하거나, 그 시간대를 못 잡는 이유를 적어 주세요.",
        missing: "영업시간을 적어 주세요. 피크 시간대가 포함되는지 확인할 수 있어요.",
    },
    topWeekday: {
        diff: "매출이 높은 요일에 쉬는 것은 아닌지 확인하고 휴무일을 조정해 보세요.",
        missing: "휴무일을 적어 주세요. 매출이 높은 요일은 쉬지 않는 것이 좋아요.",
    },
    avgMonthlySales: {
        up: "예상 월매출이 상권 평균보다 높아요. 객단가 × 하루 손님 수 × 영업일로 근거를 적거나 목표를 낮춰 보세요.",
        down: "예상 월매출이 상권 평균보다 낮아요. 보수적으로 잡은 이유를 한 줄 덧붙여 주세요.",
        diff: "예상 월매출을 상권 평균에 가깝게 다시 계산해 보세요.",
        missing: "예상 월매출과 계산 근거를 적어 주세요.",
    },
    avgRent: {
        up: "임대료를 상권 평균보다 높게 잡았어요. 입지 이유를 적거나 더 저렴한 자리를 찾아보세요.",
        down: "임대료를 상권 평균보다 낮게 잡았어요. 실제 시세를 다시 확인해 보세요.",
        diff: "임대료를 상권 평균과 비교해 다시 확인해 보세요.",
        missing: "월 임대료(보증금 포함) 계획을 적어 주세요.",
    },
    avgTicket: {
        up: "객단가가 상권 평균보다 높아요. 높은 가격을 받을 수 있는 이유(메뉴 · 서비스)를 적어 주세요.",
        down: "객단가가 상권 평균보다 낮아요. 매출 목표를 채울 손님 수가 충분한지 확인해 보세요.",
        diff: "객단가를 상권 평균과 비교해 다시 정해 보세요.",
        missing: "메뉴별 가격과 객단가를 적어 주세요.",
    },
    sameStoreCount: {
        up: "경쟁 점포를 실제보다 많이 잡았어요. 경쟁 분석을 최신 상권 데이터로 고쳐 주세요.",
        down: "경쟁 점포를 실제보다 적게 보고 있어요. 주변 동종 점포와의 차별점을 적어 주세요.",
        diff: "경쟁 점포 수를 상권 데이터에 맞춰 다시 정리해 주세요.",
        missing: "경쟁 분석에 반경 내 동종 점포 수를 적어 주세요.",
    },
    franchiseShare: {
        diff: "프랜차이즈 비중이 높은 상권이에요. 개인 창업이라면 차별점을, 프랜차이즈라면 본사 지원을 적어 주세요.",
        missing: "창업 형태(개인 · 프랜차이즈)를 적어 주세요.",
    },
    openCloseRate: {
        diff: "개업 · 폐업률을 반영해 리스크 대응 계획을 보강해 주세요.",
        missing: "폐업 위험에 대한 리스크 대응(자금 · 운영 계획)을 적어 주세요.",
    },
};

function fixFor(row: CompareRow): string {
    const f = FIX[row.key];
    if (!f) return row.verdict === "MISSING_IN_PLAN" ? "기획서에 이 내용을 적어 주세요." : "상권 데이터와 맞는지 한 번 더 확인해 주세요.";
    if (row.verdict === "MISSING_IN_PLAN") return f.missing;
    if (row.diffRate !== null) return (row.diffRate > 0 ? f.up : f.down) ?? f.diff;
    return f.diff;
}

export function buildCheckItems(rows: CompareRow[]): CheckItem[] {
    return CHECK_ORDER.flatMap((v) => rows.filter((r) => r.verdict === v))
        .slice(0, CHECK_MAX)
        .map((r) => {
            const rate = formatRate(r.diffRate);
            const detail = r.verdict === "MISSING_IN_PLAN" ? "기획서에 없음" : rate ? `상권 평균 대비 ${rate}` : VERDICT_LABEL[r.verdict];
            return { key: r.key, verdict: r.verdict, title: `${r.label} · ${detail}`, fix: fixFor(r) };
        });
}
