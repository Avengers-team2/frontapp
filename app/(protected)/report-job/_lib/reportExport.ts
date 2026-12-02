import { getExt, getReportResultData } from "./reportJob";

// name: 검토 보고서 항목 이름, shortName: 점수 카드용 짧은 이름
export type ScoreItem = { name: string; shortName: string; score: number; grade: string };
export type FixItem = { item: string; text: string };

export type ReportResult = {
    jobId: number;
    fileName: string;     // 원본 기획서 파일명
    title: string;        // 보고서 제목
    reviewedAt: string;   // 검토일
    total: number;        // 종합 점수
    totalGrade: string;   // 종합 등급 (우수 / 보통 / 미흡 / 매우 미흡)
    items: ScoreItem[];   // 항목별 점수 6개
    summary: string;      // 종합 의견
    fixes: FixItem[];     // 보완할 점
    pdf: { fileName: string; pages: number | null; size: string; url: string | null };
    originalUrl: string | null; // 원본 기획서 미리보기 주소
    fileType: string;     // 원본 파일 종류 (소문자 확장자: pdf / docx / png / jpg / jpeg)
    linkedAnalysis: LinkedAnalysis | null;  // 연결한 상권 분석 (없으면 null)
    areaComparison: AreaComparison | null;  // 상권 분석 비교 (없으면 null)
};

// ─────────────────────────────────────────
// 상권 분석 연결 · 비교 (백엔드 linkedAnalysis / areaComparison)
// ─────────────────────────────────────────
export type CompareResult = "MATCH" | "DIFF" | "MISSING";
export type KeyIndicator = { key: string; label: string; value: string; note: string | null };
export type LinkedAnalysis = {
    inputId: number | null;    // 결과 화면 주소용 (analysis_id 가 아님). 예전 job 은 없을 수 있음
    areaCode: string | null;   // 상권 코드
    areaName: string | null;   // 상권 이름 (못 찾으면 null)
    region: string;
    industry: string;
    savedAt: string;          // 2026.11.04 형식
    score: number | null;     // 상권 적합도 (100점)
    keyIndicators: KeyIndicator[]; // 백엔드가 준 순서 그대로
};
export type CompareRow = {
    group: "required" | "detail";
    key: string;
    label: string;
    analysisValue: string;
    analysisNote: string | null;
    planValue: string | null;   // 기획서에서 못 찾으면 null
    planNote: string | null;
    result: CompareResult;
    diffText: string | null;    // "+52%" 같은 보조 표기
};
export type CompareHighlight = { key: string; title: string; text: string };
export type AreaComparison = {
    rows: CompareRow[];
    highlights: CompareHighlight[];
    insight: { title: string; text: string } | null;
    detailReady: boolean;
};

// 비교 결과가 DIFF / MISSING 인 행 수 (탭 배지)
export const countDiff = (cmp: AreaComparison | null) =>
    cmp ? cmp.rows.filter((r) => r.result !== "MATCH").length : 0;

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
// 백엔드 결과(ReportResultDTO) → 화면 데이터
// ─────────────────────────────────────────
const FIX_COUNT = 5; // 보완할 점: 개선 제안 우선순위 상위 5개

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
        savedAt: formatDate(o.savedAt),
        score: o.score === null || o.score === undefined ? null : Number(o.score),
        keyIndicators: ((o.keyIndicators ?? []) as Raw[])
            .filter((k) => k.value !== null && k.value !== undefined && k.value !== "")
            .map((k) => ({ key: k.key, label: k.label, value: String(k.value), note: k.note ?? null })),
    };
}

// areaComparison → 화면용 (없으면 null)
function toAreaComparison(o: Raw | null | undefined): AreaComparison | null {
    if (!o) return null;
    return {
        rows: ((o.rows ?? []) as Raw[]).map((r) => ({
            group: r.group,
            key: r.key,
            label: r.label,
            analysisValue: r.analysisValue,
            analysisNote: r.analysisNote ?? null,
            planValue: r.planValue ?? null,
            planNote: r.planNote ?? null,
            result: r.result,
            diffText: r.diffText ?? null,
        })),
        highlights: ((o.highlights ?? []) as Raw[]).map((h) => ({ key: h.key, title: h.title, text: h.text })),
        insight: o.insight ? { title: o.insight.title, text: o.insight.text } : null,
        detailReady: Boolean(o.detailReady),
    };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toReportResult(d: any): ReportResult {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: ScoreItem[] = (d.items ?? []).map((i: any) => ({
        name: i.label,
        shortName: i.shortLabel ?? i.label,
        score: i.score,
        grade: i.grade,
    }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fixes: FixItem[] = (d.suggestions ?? []).slice(0, FIX_COUNT).map((s: any) => ({
        item: s.problem,
        text: s.action,
    }));

    return {
        jobId: d.reportJobId,
        fileName: d.fileName,
        title: d.businessItem ? `${d.businessItem} — 검토 결과` : "기획서 검토 결과",
        reviewedAt: formatDate(d.reviewedAt),
        total: d.totalScore ?? 0,
        totalGrade: d.totalGrade ?? "",
        items,
        summary: d.summary ?? "",
        fixes,
        pdf: { fileName: d.pdfFileName, pages: null, size: formatBytes(d.pdfSize), url: null },
        originalUrl: d.originalUrl ?? null,
        fileType: String(d.fileType ?? d.file_type ?? getExt(d.fileName ?? "")).toLowerCase().replace(/^\./, ""),
        linkedAnalysis: toLinkedAnalysis(d.linkedAnalysis),
        areaComparison: toAreaComparison(d.areaComparison),
    };
}

// "상권 분석 결과 보기" 주소. 결과 화면(/analysis/result/{input_id})은 상권 코드·이름·업종을 쿼리로 받는다.
// inputId 또는 areaCode 가 없으면(예전 job) 결과 화면을 열 수 없어서 입력 화면으로 보낸다.
export function buildAnalysisResultHref(a: LinkedAnalysis): string {
    if (a.inputId === null || !a.areaCode) return "/analysis";
    const query = new URLSearchParams({ area: a.areaCode });
    if (a.areaName) query.set("areaName", a.areaName);
    query.set("industry", a.industry);
    return `/analysis/result/${a.inputId}?${query}`;
}

