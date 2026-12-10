import { countNeedCheck, normalizeComparison, type AreaComparison, type FitLevel } from "./marketCompare";
import { getExt, getReportResultData } from "./reportJob";

export type { AreaComparison, CompareRow, CompareVerdict, CompareGroup } from "./marketCompare";

// name: 검토 보고서 항목 이름, shortName: 점수 카드용 짧은 이름
export type ScoreItem = { name: string; shortName: string; score: number; grade: string };
export type FixTag = "finance" | "area" | "plan"; // 재무 / 상권 / 기획서
export type FixItem = { item: string; text: string; tag: FixTag };

// 재무 수치 점검 한 줄 (백엔드 finance_checks). result: 일치 / 불일치 / 근거 누락 → 그 밖의 값은 UNKNOWN 으로 두고 rawResult 를 그대로 보여 준다
export type FinanceResult = "MATCH" | "MISMATCH" | "MISSING" | "UNKNOWN";
export type FinanceCheck = {
    label: string;
    original: string | null;
    formula: string | null;
    result: FinanceResult;
    rawResult: string;
    fit: FitLevel;             // 내용 기준 적합성 (화면 배지). 백엔드가 안 주면 result 로 대신 계산
    fitReason: string | null;  // 적합성 판단 이유 한 줄
    fix: string | null;        // 수정 방법 문장
    missingInputs: string[];   // 근거 누락일 때 기획서에 실제로 없는 값 (예: "하루 고객 수"). 예전 결과는 빈 배열
    missingNote: string | null; // 무엇이 없어 검산하지 못했는지 + 적는 방법 안내 문장
};

// 기획서에서 빠졌거나 근거가 약한 평가 항목 (백엔드 missingItems / weakItems). 예전 결과는 빈 배열
export type ItemNotice = { itemKey: string; label: string; guide: string };

// 내용 부족·불일치 안내 (백엔드 notices). 결과 화면 박스와 팝업이 이 목록만 쓴다. 예전 결과는 빈 배열
export type NoticeType = "ITEM_MISSING" | "UNREADABLE_CONTENT" | "FINANCE_MISSING" | "FINANCE_MISMATCH" | "ITEM_TOO_SHORT" | "NO_NUMBERS" | "HEADING_MISMATCH";
export type Notice = { type: NoticeType; itemKey: string | null; label: string; message: string; guide: string }; // label = 백엔드 target
// 화면에 보여 주는 유형 순서(백엔드 정렬 순서와 같다)와 이름
export const NOTICE_ORDER: NoticeType[] = ["ITEM_MISSING", "UNREADABLE_CONTENT", "FINANCE_MISSING", "FINANCE_MISMATCH", "ITEM_TOO_SHORT", "NO_NUMBERS", "HEADING_MISMATCH"];
export const NOTICE_TITLE: Record<NoticeType, string> = {
    ITEM_MISSING: "빠진 항목",
    UNREADABLE_CONTENT: "읽지 못한 내용",
    FINANCE_MISSING: "재무 값 누락",
    FINANCE_MISMATCH: "재무 계산 불일치",
    ITEM_TOO_SHORT: "분량 부족",
    NO_NUMBERS: "숫자 근거 없음",
    HEADING_MISMATCH: "제목과 내용 불일치",
};

// 기획서에서 값을 읽지 못한 경우 (null / 빈 값 / "[판독불가]") → 화면에 "읽지 못했어요"로 표시
export const isUnreadable = (original: string | null) =>
    original === null || original.replace(/\s/g, "") === "" || original.replace(/\s/g, "").includes("판독불가");

export type ReportResult = {
    jobId: number;
    fileName: string;     // 원본 기획서 파일명
    title: string;        // 보고서 제목
    reviewedAt: string;   // 검토일
    total: number;        // 종합 점수
    totalGrade: string;   // 종합 등급 (우수 / 보통 / 미흡 / 매우 미흡)
    items: ScoreItem[];   // 항목별 점수 6개
    summary: string;      // 종합 의견
    finalOpinion: string; // 최종 의견 (없으면 빈 문자열)
    fixes: FixItem[];     // 보완할 점
    pdf: { fileName: string; pages: number | null; size: string; url: string | null; previewUrl: string | null }; // previewUrl: 보고서 PDF 미리보기(inline)
    originalUrl: string | null; // 원본 기획서 미리보기 주소
    fileType: string;     // 원본 파일 종류 (소문자 확장자: pdf / docx / png / jpg / jpeg)
    linkedAnalysis: LinkedAnalysis | null;  // 연결한 상권 분석 (없으면 null)
    areaComparison: AreaComparison | null;  // 상권 분석 비교 (없으면 null)
    financeChecks: FinanceCheck[];          // 재무 수치 점검 (백엔드 응답이 없으면 빈 배열 → 화면에서 숨김)
    notices: Notice[];                      // 유형별 안내 통합 목록 (없으면 빈 배열 → 안내 박스·팝업 없음)
    missingItems: ItemNotice[];             // 기획서에서 찾지 못한 항목 (없으면 빈 배열 → 안내 박스 숨김)
    shortItems: ItemNotice[];               // 키워드는 있으나 한두 문장뿐이라 평가하기 어려운 항목
    weakItems: ItemNotice[];                // 숫자·기간 근거를 더하면 좋은 항목
    financeEmpty: boolean;                  // 재무 값이 하나도 없음 → 검산 카드 대신 안내 박스
    financeChecklist: string[];             // financeEmpty 일 때 기획서에 적어야 할 값
    financeMissingSummary: string | null;   // "재무 검산 7개 중 N개는 기획서에 값이 없어 확인하지 못했습니다."
};

// ─────────────────────────────────────────
// 상권 분석 연결 · 비교 (백엔드 linkedAnalysis / areaComparison)
// ─────────────────────────────────────────
export type KeyIndicator = { key: string; label: string; value: string; note: string | null };
export type LinkedAnalysis = {
    inputId: number | null;    // 결과 화면 주소용 (analysis_id 가 아님). 예전 job 은 없을 수 있음
    areaCode: string | null;   // 상권 코드
    areaName: string | null;   // 상권 이름 (못 찾으면 null)
    region: string;
    industry: string;
    industryCode: string | null; // 업종 코드 (결과 화면 주소용)
    savedAt: string;          // 2026.11.04 형식
    score: number | null;     // 상권 적합도 (100점)
    keyIndicators: KeyIndicator[]; // 백엔드가 준 순서 그대로
};
// 확인이 필요한 비교 항목 수 (탭 배지: 차이 · 큰 차이 · 기획서에 없음)
export const countDiff = countNeedCheck;

// 보완 필요 기준: 등급 "미흡" 이하 = 60점 미만 (백엔드 report_score_util과 같은 기준)
export const PASS_SCORE = 60;
export const isWeak = (score: number) => score < PASS_SCORE;

// 검토 결과 불러오기 (GET /reports/jobs/{id}/result)
export async function getReportResult(jobId: number | null): Promise<ReportResult> {
    // 주소에 검토 요청 번호(job)가 없으면 결과를 불러올 수 없으므로 오류 화면으로 보낸다
    if (jobId === null) throw new Error("검토 요청 번호가 없어요.");
    return toReportResult(await getReportResultData(jobId));
}

// ─────────────────────────────────────────
// 백엔드 결과(ReportResultDTO) → 화면 데이터 (raw: 백엔드가 준 JSON 그대로)
// ─────────────────────────────────────────
const FIX_COUNT = 5; // 보완할 점: 개선 제안 우선순위 상위 5개
const FIX_FINANCE_MAX = 3; // 그중 재무 오류는 최대 3개 (남는 칸이 없으면 재무로 채움)

// 곱셈 기호 통일: 숫자 사이의 x / X / * → ×
export const normalizeTimes = (v: string) => v.replace(/(?<=[\d)\s])\s*[xX*]\s*(?=[\d(])/g, " × ").replace(/\s{2,}/g, " ");

// 백엔드 suggestions 에는 category 가 없어서 문장으로 구분한다 (category 가 오면 그 값을 우선 사용)
// 재무: 백엔드가 재무 점검 결과로 만드는 문장("○○ 수치 오류" / "손익분기점 …") + 재무 항목 이름이 들어간 경우
function tagOf(s: Raw, financeLabels: string[]): FixTag {
    const c = String(s.category ?? "").trim();
    if (["finance", "재무"].includes(c)) return "finance";
    if (["area", "상권"].includes(c)) return "area";
    if (["plan", "기획서"].includes(c)) return "plan";
    const problem = String(s.problem ?? "");
    if (/수치 오류|손익분기점/.test(problem) || financeLabels.some((l) => l && problem.startsWith(l))) return "finance";
    if (/상권 (분석|비교|데이터)|상권과|상권의|상권 분석/.test(`${problem} ${s.action ?? ""}`)) return "area";
    return "plan";
}

// "보완하면 좋은 내용"이 이미 알려 주는 개선 제안인지 (같은 내용이 두 번 나오지 않게 보완할 점에서는 뺀다)
//  - 항목 안내(빠진 항목·분량 부족·숫자 근거 없음): 제안 제목이 항목 이름으로 시작하고 "찾지 못/짧/수치" 문구가 있다
//  - 재무 안내(값 누락·계산 불일치): 제안 제목이 재무 검산 항목 이름으로 시작한다 (예: "창업 비용 합계 수치 오류")
function coveredByNotice(problem: string, notices: Notice[]): boolean {
    return notices.some((n) => {
        if (!n.label || !problem.startsWith(n.label)) return false;
        if (n.type === "FINANCE_MISSING" || n.type === "FINANCE_MISMATCH") return true;
        if (n.type === "ITEM_MISSING" || n.type === "ITEM_TOO_SHORT") return /찾지 못|짧습니다/.test(problem);
        if (n.type === "NO_NUMBERS") return /수치|근거/.test(problem);
        return false;
    });
}

// 재무 최대 3개 + 나머지 채우고, 남는 칸은 재무로 채운다. 순서는 원래 우선순위 그대로
function pickFixes(list: FixItem[]): FixItem[] {
    const chosen = new Set<number>();
    let finance = 0;
    list.forEach((f, i) => {
        if (chosen.size >= FIX_COUNT) return;
        if (f.tag === "finance") {
            if (finance >= FIX_FINANCE_MAX) return;
            finance += 1;
        }
        chosen.add(i);
    });
    list.forEach((_, i) => {
        if (chosen.size < FIX_COUNT) chosen.add(i);
    });
    return list.filter((_, i) => chosen.has(i));
}

function formatBytes(bytes: number | null | undefined) {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

function formatDate(iso: string | null | undefined) {
    if (!iso) return "";
    const d = new Date(iso);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

// linkedAnalysis → 화면용 (없으면 null)
function toLinkedAnalysis(o: Raw | null | undefined): LinkedAnalysis | null {
    if (!o) return null;
    return {
        inputId: o.inputId ?? null,
        areaCode: o.areaCode ?? null,
        areaName: o.areaName ?? null,
        region: o.region,
        industry: o.industry,
        industryCode: o.industryCode ?? null,
        savedAt: formatDate(o.savedAt),
        score: o.score === null || o.score === undefined ? null : Math.round(Number(o.score)), // 63.4 → 63 (상권 분석 화면과 같게)
        keyIndicators: ((o.keyIndicators ?? []) as Raw[])
            .filter((k) => k.value !== null && k.value !== undefined && k.value !== "")
            .map((k) => ({ key: k.key, label: k.label, value: String(k.value), note: k.note ?? null })),
    };
}

const FINANCE_RESULT: Record<string, FinanceResult> = { "일치": "MATCH", "불일치": "MISMATCH", "근거 누락": "MISSING" };
const FIT_LEVELS = new Set<string>(["FIT", "REVIEW", "UNKNOWN"]);
const FIT_FROM_RESULT: Record<FinanceResult, FitLevel> = { MATCH: "FIT", MISMATCH: "REVIEW", MISSING: "UNKNOWN", UNKNOWN: "UNKNOWN" };

// finance_checks / financeChecks 둘 다 대응
const norm = (v: string | null) => (v === null ? null : normalizeTimes(v));
function toFinanceChecks(raw: Raw): FinanceCheck[] {
    const list = raw.financeChecks ?? raw.finance_checks;
    if (!Array.isArray(list)) return [];
    return (list as Raw[]).map((c) => {
        const rawResult = String(c.result ?? "").trim();
        const text = (v: unknown) => (v === null || v === undefined || String(v).trim() === "" ? null : String(v));
        const result = FINANCE_RESULT[rawResult] ?? "UNKNOWN";
        const fit = FIT_LEVELS.has(c.fit) ? (c.fit as FitLevel) : FIT_FROM_RESULT[result];
        return {
            label: String(c.label ?? ""),
            original: norm(text(c.original)),
            formula: norm(text(c.formula)),
            result,
            rawResult,
            fit,
            fitReason: text(c.fitReason ?? c.fit_reason),
            fix: norm(text(c.fix)),
            missingInputs: Array.isArray(c.missingInputs ?? c.missing_inputs) ? ((c.missingInputs ?? c.missing_inputs) as unknown[]).map(String) : [],
            missingNote: norm(text(c.missingNote ?? c.missing_note)),
        };
    });
}

// notices → 화면용. 알 수 없는 유형은 버린다
function toNotices(list: unknown): Notice[] {
    if (!Array.isArray(list)) return [];
    return (list as Raw[])
        .filter((n) => NOTICE_ORDER.includes(n.type))
        .map((n) => ({ type: n.type as NoticeType, itemKey: n.itemKey ?? n.item_key ?? null, label: String(n.target ?? n.label ?? ""), message: String(n.message ?? ""), guide: String(n.guide ?? "") }));
}

// missingItems / weakItems → 화면용 (없거나 배열이 아니면 빈 배열)
function toItemNotices(list: unknown): ItemNotice[] {
    if (!Array.isArray(list)) return [];
    return (list as Raw[]).map((n) => ({
        itemKey: String(n.itemKey ?? n.item_key ?? ""),
        label: String(n.label ?? ""),
        guide: String(n.guide ?? ""),
    }));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toReportResult(raw: any): ReportResult {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: ScoreItem[] = (raw.items ?? []).map((i: any) => ({
        name: i.label,
        shortName: i.shortLabel ?? i.label,
        score: i.score,
        grade: i.grade,
    }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const financeChecks = toFinanceChecks(raw);
    const financeLabels = financeChecks.map((c) => c.label);
    const missingItems = toItemNotices(raw.missingItems ?? raw.missing_items);
    const notices0 = toNotices(raw.notices);
    const notices: Notice[] =
        notices0.length > 0
            ? notices0
            : missingItems.map((m) => ({ type: "ITEM_MISSING" as NoticeType, itemKey: m.itemKey, label: m.label, message: `${m.label} 내용을 찾지 못했어요.`, guide: m.guide })); // notices 가 없는 예전 결과
    const fixes: FixItem[] = pickFixes(
        (raw.suggestions ?? [])
            .filter((s: Raw) => !coveredByNotice(String(s.problem ?? ""), notices))
            .map((s: Raw) => ({
                item: normalizeTimes(String(s.problem ?? "")),
                text: normalizeTimes(String(s.action ?? "")),
                tag: tagOf(s, financeLabels),
            })),
    );
    return {
        jobId: raw.reportJobId,
        fileName: raw.fileName,
        title: raw.businessItem ? `${raw.businessItem} — 검토 결과` : "기획서 검토 결과",
        reviewedAt: formatDate(raw.reviewedAt),
        total: raw.totalScore ?? 0,
        totalGrade: raw.totalGrade ?? "",
        items,
        summary: raw.summary ?? "",
        finalOpinion: String(raw.finalOpinion ?? raw.final_opinion ?? "").trim(),
        fixes,
        pdf: { fileName: raw.pdfFileName, pages: null, size: formatBytes(raw.pdfSize), url: null, previewUrl: raw.pdfPreviewUrl ?? raw.pdf_preview_url ?? null },
        originalUrl: raw.originalUrl ?? null,
        fileType: String(raw.fileType ?? raw.file_type ?? getExt(raw.fileName ?? "")).toLowerCase().replace(/^\./, ""),
        linkedAnalysis: toLinkedAnalysis(raw.linkedAnalysis),
        areaComparison: normalizeComparison(raw.areaComparison),
        financeChecks,
        notices,
        missingItems,
        shortItems: toItemNotices(raw.shortItems ?? raw.short_items),
        weakItems: toItemNotices(raw.weakItems ?? raw.weak_items),
        financeEmpty: raw.financeEmpty === true || raw.finance_empty === true,
        financeChecklist: Array.isArray(raw.financeChecklist) ? raw.financeChecklist.map(String) : [],
        financeMissingSummary: raw.financeMissingSummary ? String(raw.financeMissingSummary) : null,
    };
}

// "상권 분석 결과 보기" 주소. 결과 화면(/analysis/result/{input_id})은 상권 코드·이름·업종을 쿼리로 받는다.
// inputId 또는 areaCode 가 없으면(예전 job) 결과 화면을 열 수 없어서 입력 화면으로 보낸다.
export function buildAnalysisResultHref(a: LinkedAnalysis): string {
    if (a.inputId === null || !a.areaCode) return "/analysis";
    const query = new URLSearchParams({ area: a.areaCode });
    if (a.areaName) query.set("areaName", a.areaName);
    query.set("industry", a.industry);
    if (a.industryCode) query.set("industryCode", a.industryCode);
    return `/analysis/result/${a.inputId}?${query}`;
}

