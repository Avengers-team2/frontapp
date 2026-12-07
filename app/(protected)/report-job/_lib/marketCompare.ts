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
    planQuote: string | null;      // 기획서 원문 한 줄 (못 찾으면 null)
    basisMissing: string[];        // 기획서에 빠진 근거 목록 (예: 좌석 수 · 회전율)
    fix: string | null;            // 백엔드가 준 수정 방법 문장 (없으면 프론트 표 문구를 쓴다)
};

export type CompareInsight = { title: string; text: string };
export type AreaComparison = {
    rows: CompareRow[];
    insight: CompareInsight | null;
};

export const GROUPS: { id: CompareGroup; title: string; hint: string }[] = [
    { id: "LOCATION", title: "입지 조건", hint: "지역 · 업종이 같아야 비교할 수 있습니다" },
    { id: "CUSTOMER", title: "고객", hint: "기획서의 타깃 고객과 비교합니다" },
    { id: "TIME", title: "시간", hint: "기획서의 영업시간 · 휴무일과 비교합니다" },
    { id: "MONEY", title: "돈", hint: "기획서의 예상 매출 · 임대료 · 객단가와 비교합니다" },
    { id: "COMPETITION", title: "경쟁 · 안정성", hint: "기획서의 경쟁 분석 · 창업 형태 · 리스크 대응과 비교합니다" },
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
// 적합성 판정 (백엔드가 verdict 를 주지 않을 때만 프론트에서 계산)
//  백엔드 report_area_compare_util.py 와 같은 기준 (2026-12-04, 문체 가이드 8장)
//  ratio = 기획서 값 ÷ 상권 값. 1.2배 이내 적합 / 1.5배 이내 검토 필요 / 그 밖 검토 필요(진한 색)
//  방향을 본다: 매출·임대료는 높게 잡았을 때만, 동종 점포 수는 낮게 잡았을 때만, 객단가는 양쪽 모두 확인
//  상권 값 없음 → 데이터 없음, 기획서 값 없음 → 기획서에 없음 (둘 다 화면에서는 '확인 불가')
// ─────────────────────────────────────────
export const FIT_LIMIT = 1.2;
export const BIG_LIMIT = 1.5;
type NumberRule = "high_only" | "low_only" | "both";
const NUMBER_RULES: Record<string, NumberRule> = {
    avgMonthlySales: "high_only",
    avgRent: "high_only",
    avgTicket: "both",
    sameStoreCount: "low_only",
};

export function fitVerdict(key: string, ratio: number): CompareVerdict {
    const rule = NUMBER_RULES[key] ?? "both";
    if (key === "avgRent" && ratio < 0.5) return "DIFF"; // 임대료를 평균의 절반 아래로 잡으면 시세 확인 필요
    const over = rule === "low_only" ? 0 : ratio;
    const under = rule === "high_only" ? 0 : ratio > 0 ? 1 / ratio : Infinity;
    const worst = Math.max(over, under);
    if (worst <= FIT_LIMIT) return "MATCH";
    return worst <= BIG_LIMIT ? "DIFF" : "BIG_DIFF";
}

export function calcDiffRate(analysis: number | null, plan: number | null): number | null {
    if (analysis === null || plan === null || analysis === 0) return null;
    return ((plan - analysis) / Math.abs(analysis)) * 100;
}

const squash = (s: string) => s.replace(/\s+/g, "");

export function judge(
    key: string,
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
        return fitVerdict(key, planNumber / analysisNumber);
    }
    // 글 항목은 서로 포함하면 적합으로 본다 (예: "30~40대" ⊂ "30~40대 직장인")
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

// 문체 가이드: 차이는 비율(+52%)이 아니라 "평균의 ○배"로 쓴다 (소수 첫째 자리)
export function formatTimes(rate: number | null) {
    if (rate === null) return null;
    return `상권 평균의 ${Math.max(0, 1 + rate / 100).toFixed(1)}배`;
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
    const verdict = given ?? judge(def?.key ?? String(r.key), analysisValue, planValue, analysisNumber, planNumber);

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
        planQuote: text(r.planQuote),
        basisMissing: Array.isArray(r.basisMissing)
            ? r.basisMissing.map((b: unknown) => text(b)).filter((b: string | null): b is string => b !== null)
            : [],
        fix: text(r.fix),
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
    planQuote: null,
    basisMissing: [],
    fix: null,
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
// 화면에는 판정 5종 대신 적합성 3단계를 보여 준다 (백엔드 판정 값은 그대로)
export const VERDICT_LABEL: Record<CompareVerdict, string> = {
    MATCH: "적합",
    DIFF: "검토 필요",
    BIG_DIFF: "검토 필요",
    MISSING_IN_PLAN: "확인 불가",
    NO_DATA: "확인 불가",
};

export type FitLevel = "FIT" | "REVIEW" | "UNKNOWN";
export const FIT_ORDER: FitLevel[] = ["FIT", "REVIEW", "UNKNOWN"];
export const FIT_LABEL: Record<FitLevel, string> = { FIT: "적합", REVIEW: "검토 필요", UNKNOWN: "확인 불가" };
export const fitOf = (v: CompareVerdict): FitLevel =>
    v === "MATCH" ? "FIT" : v === "DIFF" || v === "BIG_DIFF" ? "REVIEW" : "UNKNOWN";

export function countFits(rows: CompareRow[]): Record<FitLevel, number> {
    const out: Record<FitLevel, number> = { FIT: 0, REVIEW: 0, UNKNOWN: 0 };
    for (const r of rows) out[fitOf(r.verdict)] += 1;
    return out;
}

export function countVerdicts(rows: CompareRow[]): Record<CompareVerdict, number> {
    const out: Record<CompareVerdict, number> = { MATCH: 0, DIFF: 0, BIG_DIFF: 0, MISSING_IN_PLAN: 0, NO_DATA: 0 };
    for (const r of rows) out[r.verdict] += 1;
    return out;
}

// 탭 배지: 확인이 필요한 항목 수 (차이 · 큰 차이 · 기획서에 없음. 데이터 없음은 제외)
export const countNeedCheck = (cmp: AreaComparison | null) =>
    cmp ? cmp.rows.filter((r) => r.verdict === "DIFF" || r.verdict === "BIG_DIFF" || r.verdict === "MISSING_IN_PLAN").length : 0;

// 근거가 빠져 DIFF 로 온 행 (= 근거 보완)
//  숫자 항목: 1.2배 이내로 맞는데 DIFF 인 경우
//  글 항목(diffRate 없음): 숫자로 가를 수 없어 basisMissing 이 있으면 근거 보완으로 본다
//   (값이 실제로 다른 경우도 섞일 수 있어, 백엔드가 구분 필드를 주면 그것으로 바꾼다)
export const isBasisOnly = (r: CompareRow) =>
    r.verdict === "DIFF" &&
    r.basisMissing.length > 0 &&
    (r.diffRate === null || fitVerdict(r.key, 1 + r.diffRate / 100) === "MATCH");

// 적합(MATCH)이지만 근거가 빠져 보완하면 좋은 행 (개수·탭 배지에는 넣지 않는다)
export const isPolishOnly = (r: CompareRow) => r.verdict === "MATCH" && r.basisMissing.length > 0;

// "좌석 수·회전율 외 1개" (2개까지는 모두, 그 이상은 앞의 2개 + 나머지 개수)
export function basisSummary(items: string[]): string {
    const head = items.slice(0, 2).join("·");
    return items.length > 2 ? `${head} 외 ${items.length - 2}개` : head;
}

// ─────────────────────────────────────────
// 먼저 확인할 항목 (큰 차이 → 숫자 차이 → 근거 보완 → 기획서에 없음 → 근거가 빠진 데이터 없음, 최대 5개)
// ─────────────────────────────────────────
// title: 항목 이름 · tag: 판정 근거 한 줄 · facts: 기획서 값과 상권 값 (문체 가이드 ①② 원문 · 대조) · fix: 무엇을 어떻게 고칠지 (④ 다음 행동)
export type CheckItem = { key: string; verdict: CompareVerdict; title: string; tag: string; facts: string | null; fix: string };
// 정렬 순위: 목록에 넣지 않을 행은 null
function checkRank(r: CompareRow): number | null {
    if (r.verdict === "BIG_DIFF") return 0;
    if (r.verdict === "DIFF") return isBasisOnly(r) ? 2 : 1;
    if (r.verdict === "MISSING_IN_PLAN") return 3;
    if (r.verdict === "NO_DATA" && r.basisMissing.length > 0) return 4;
    if (isPolishOnly(r)) return 5;
    return null;
}
const CHECK_MAX = 5;

// 항목별 고치는 방향 한 줄. up: 기획서가 상권보다 높을 때, down: 낮을 때
const FIX: Record<string, { up?: string; down?: string; diff: string; missing: string }> = {
    region: {
        diff: "기획서의 지역과 상권 분석 지역이 다릅니다. 지역을 같게 맞추거나 기획서의 지역으로 상권을 다시 분석해 주세요.",
        missing: "기획서에 창업 지역(구 · 동)이 없어 확인하지 못했습니다. 지역을 적어 주세요.",
    },
    industry: {
        diff: "기획서의 업종과 분석한 업종이 다릅니다. 업종을 맞추거나 기획서의 업종으로 상권을 다시 분석해 주세요.",
        missing: "기획서에 업종이 없어 확인하지 못했습니다. 업종(예: 중식당)을 적어 주세요.",
    },
    mainAge: {
        diff: "기획서의 타깃 연령대가 상권의 주 연령대와 다릅니다. 타깃을 맞추거나 이 연령대를 끌어올 방법을 적어 주세요.",
        missing: "기획서에 타깃 연령대가 없어 확인하지 못했습니다. 연령대를 적어 주세요.",
    },
    genderShare: {
        diff: "기획서의 타깃 성별이 상권의 성별 매출 비중과 다릅니다. 메뉴나 홍보 대상을 상권 구성에 맞출지 적어 주세요.",
        missing: "기획서에 타깃 성별이 없어 확인하지 못했습니다. 성별 구성을 적어 주세요.",
    },
    workResident: {
        diff: "기획서의 고객 설명이 상권의 직장 · 거주 구성과 다릅니다. 주 고객이 직장인인지 거주민인지 적어 주세요.",
        missing: "기획서에 직장인 · 거주민 구분이 없어 확인하지 못했습니다. 주 고객을 적어 주세요.",
    },
    peakTime: {
        diff: "기획서의 영업시간에 상권의 피크 시간대가 모두 들어가지 않습니다. 영업시간을 조정하거나 그 시간대를 운영하지 않는 이유를 적어 주세요.",
        missing: "기획서에 영업시간이 없어 피크 시간대와 비교하지 못했습니다. 영업시간을 적어 주세요.",
    },
    topWeekday: {
        diff: "기획서의 휴무일이 상권에서 매출이 가장 높은 요일과 겹칩니다. 휴무일을 조정하거나 이유를 적어 주세요.",
        missing: "기획서에 휴무일이 없어 확인하지 못했습니다. 휴무일을 적어 주세요.",
    },
    avgMonthlySales: {
        up: "기획서의 예상 월매출이 상권 평균보다 높습니다. 객단가 × 하루 손님 수 × 영업일의 계산 근거를 적어 주세요.",
        down: "기획서의 예상 월매출이 상권 평균보다 낮습니다. 낮게 잡은 이유를 한 줄 적어 주세요.",
        diff: "예상 월매출을 상권 평균과 비교해 근거를 적어 주세요.",
        missing: "기획서에 예상 월매출과 계산 근거가 없어 확인하지 못했습니다. 두 가지를 적어 주세요.",
    },
    avgRent: {
        up: "기획서의 임대료가 상권 평균보다 높습니다. 이 자리를 고른 이유를 적어 주세요.",
        down: "기획서의 임대료가 상권 평균보다 낮습니다. 실제 시세를 확인한 결과를 적어 주세요.",
        diff: "임대료를 상권 평균과 비교해 근거를 적어 주세요.",
        missing: "기획서에 월 임대료(보증금 포함)가 없어 확인하지 못했습니다. 금액을 적어 주세요.",
    },
    avgTicket: {
        up: "기획서의 객단가가 상권 평균보다 높습니다. 이 가격을 받을 수 있는 이유(메뉴, 서비스)를 적어 주세요.",
        down: "기획서의 객단가가 상권 평균보다 낮습니다. 매출 목표에 필요한 하루 손님 수를 적어 주세요.",
        diff: "객단가를 상권 평균과 비교해 근거를 적어 주세요.",
        missing: "기획서에 메뉴별 가격과 객단가가 없어 확인하지 못했습니다. 두 가지를 적어 주세요.",
    },
    sameStoreCount: {
        up: "기획서의 경쟁 점포 수가 상권 데이터보다 많습니다. 경쟁 분석을 상권 데이터에 맞춰 고쳐 주세요.",
        down: "기획서의 경쟁 점포 수가 상권 데이터보다 적습니다. 주변 동종 점포와의 차별점을 적어 주세요.",
        diff: "경쟁 점포 수를 상권 데이터에 맞춰 다시 적어 주세요.",
        missing: "기획서에 반경 내 동종 점포 수가 없어 확인하지 못했습니다. 점포 수를 적어 주세요.",
    },
    franchiseShare: {
        diff: "이 상권은 프랜차이즈 비중이 높습니다. 개인 창업이면 차별점을, 프랜차이즈 창업이면 본사 지원을 적어 주세요.",
        missing: "기획서에 창업 형태가 없어 확인하지 못했습니다. 개인 창업인지 프랜차이즈인지 적어 주세요.",
    },
    openCloseRate: {
        diff: "이 상권의 개업 · 폐업률을 리스크 대응 계획에 반영해 주세요.",
        missing: "기획서에 폐업 위험에 대한 대응(자금, 운영 계획)이 없어 확인하지 못했습니다. 대응 계획을 적어 주세요.",
    },
};

function fixFor(row: CompareRow): string {
    if (row.fix) return row.fix;
    if (isPolishOnly(row)) return "빠진 근거를 기획서에 적어 두면 더 좋아요.";
    if (isBasisOnly(row) || row.verdict === "NO_DATA") return "빠진 근거를 기획서에 적어 주세요.";
    const f = FIX[row.key];
    if (!f) return row.verdict === "MISSING_IN_PLAN" ? "기획서에 이 내용을 적어 주세요." : "상권 데이터와 맞는지 확인해 주세요.";
    if (row.verdict === "MISSING_IN_PLAN") return f.missing;
    if (row.diffRate !== null) return (row.diffRate > 0 ? f.up : f.down) ?? f.diff;
    return f.diff;
}

// "기획서 4,200만 원 · 상권 2,600만 원" (값이 없는 쪽은 뺀다)
function factsFor(row: CompareRow): string | null {
    const plan = row.planNumber !== null ? formatNumber(row.planNumber, row.unit) : row.planValue;
    const area = row.analysisNumber !== null ? formatNumber(row.analysisNumber, row.unit) : row.analysisValue;
    const parts = [plan ? `기획서 ${plan}` : "기획서 내용 없음", area ? `상권 ${area}` : null].filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
}

export function buildCheckItems(rows: CompareRow[]): CheckItem[] {
    return rows
        .map((r) => ({ r, rank: checkRank(r) }))
        .filter((x): x is { r: CompareRow; rank: number } => x.rank !== null)
        .sort((a, b) => a.rank - b.rank) // 정렬은 안정적이라 같은 순위는 표 순서를 지킨다
        .slice(0, CHECK_MAX)
        .map(({ r }) => {
            const times = formatTimes(r.diffRate);
            const tag = isPolishOnly(r)
                ? "적합 · 보완하면 좋은 점"
                : r.verdict === "MISSING_IN_PLAN"
                    ? "확인 불가 · 기획서에 없음"
                    : r.verdict === "NO_DATA"
                      ? "확인 불가 · 근거 보완"
                      : isBasisOnly(r)
                        ? "검토 필요 · 근거 보완"
                        : `검토 필요${times ? ` · ${times}` : ""}`;
            return { key: r.key, verdict: r.verdict, title: r.label, tag, facts: factsFor(r), fix: fixFor(r) };
        });
}
