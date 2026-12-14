// ─────────────────────────────────────────
// 연결 설정 (팀 설정에 맞춰 이 부분만 확인)
// ─────────────────────────────────────────
const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
const REPORT_PREFIX = "/reports"; // main.py의 include_router prefix와 같게

// 로그인 토큰 (쿠키 방식이면 비워 두기, 헤더 방식이면 팀 코드에 맞춰 넣기)
function authHeaders(): Record<string, string> {
    return {};
}

// ─────────────────────────────────────────
// 업로드 가능한 파일 (백엔드 report_job_service와 동일하게)
// ─────────────────────────────────────────
export const ACCEPT = ".pdf,.docx,.png,.jpg,.jpeg";
const ALLOWED = ["pdf", "docx", "png", "jpg", "jpeg"];
export const MAX_SIZE_MB = 10;

export function getExt(name: string) {
    return name.split(".").pop()?.toLowerCase() ?? "";
}

// 문제가 있으면 안내 문구, 없으면 null
export function validateFile(file: File): string | null {
    if (!ALLOWED.includes(getExt(file.name))) {
        return "PDF, DOCX, PNG, JPG 파일만 올릴 수 있어요";
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        return `파일 용량은 ${MAX_SIZE_MB}MB까지 올릴 수 있어요.`;
    }
    return null;
}

export function formatSize(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

// ─────────────────────────────────────────
// 백엔드 데이터 모양
// ─────────────────────────────────────────
// 백엔드 ReportStatus 와 동일
export type ReportJobStatus = "PENDING" | "FILE_CHECK" | "AI_REVIEW" | "SUMMARIZING" | "COMPLETED" | "FAILED";

export type ReportJob = {
    id: number;
    fileName: string;
    fileType: string;
    fileSize: number;
    pageCount: number | null;
    status: ReportJobStatus;
    errorMessage: string | null;
};

// 응답을 화면에서 쓰기 좋은 모양으로 (camelCase · snake_case 둘 다 대응)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toJob(d: any): ReportJob {
    // 응답이 비었거나 핵심 값이 없으면 화면이 깨지기 전에 오류로 알린다
    const id = d?.reportJobId ?? d?.report_job_id;
    const rawStatus = d?.reportJobStatus ?? d?.report_job_status;
    if (id === undefined || id === null || rawStatus === undefined || rawStatus === null) {
        throw new ApiError(0, "서버 응답을 이해하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    return {
        id: d.reportJobId ?? d.report_job_id,
        fileName: d.reportJobFileName ?? d.report_job_file_name,
        fileType: d.reportJobFileType ?? d.report_job_file_type,
        fileSize: d.reportJobFileSize ?? d.report_job_file_size,
        pageCount: d.reportJobPageCount ?? d.report_job_page_count ?? null,
        status: String(d.reportJobStatus ?? d.report_job_status).toUpperCase() as ReportJobStatus,
        errorMessage: d.reportJobErrorMessage ?? d.report_job_error_message ?? null,
    };
}

// 서버가 돌려준 오류 (status: 401 로그인 필요, 400 잘못된 파일, 409 상태 충돌 등)
export class ApiError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

// 기획서와 연결한 상권이 다를 때 (409 + data). 오류 화면이 아니라 불일치 팝업으로 처리한다
export type AreaMismatch = {
    planRegion: string;
    planIndustry: string;
    analysisRegion: string;
    analysisIndustry: string;
    regionMismatch: boolean;
    industryMismatch: boolean;
};

export class MismatchError extends Error {
    constructor(public data: AreaMismatch) {
        super("기획서와 연결한 상권이 달라요");
    }
}

// 상권 연결 없이 기획서만 검토하는데 내용이 부족할 때 (409 + data.kind === "plan_insufficient")
export type PlanInsufficient = {
    items: { key: string; label: string; enough: boolean }[];
    financeNote: string | null;
};

export class InsufficientError extends Error {
    constructor(public data: PlanInsufficient) {
        super("기획서 내용이 부족해요");
    }
}

const isDev = process.env.NODE_ENV === "development";

// 요청마다 기다리는 최대 시간(ms). 넘으면 무한 로딩 대신 오류로 처리한다
const TIMEOUT_DEFAULT = 20_000;
const TIMEOUT_UPLOAD = 120_000;
const TIMEOUT_START = 120_000; // 시작 요청은 서버가 파일을 읽는 동안 걸릴 수 있다

type RequestOptions = RequestInit & { timeoutMs?: number };

// 서버가 준 오류 문구 (FastAPI 422의 detail은 배열이라 문자열이 아니면 쓰지 않는다)
function serverMessage(body: unknown): string | null {
    const b = body as { detail?: unknown; message?: unknown } | null;
    if (typeof b?.detail === "string" && b.detail) return b.detail;
    if (typeof b?.message === "string" && b.message) return b.message;
    return null;
}

async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
    const { timeoutMs = TIMEOUT_DEFAULT, ...rest } = init;

    let res: Response;
    try {
        res = await fetch(`${API_URL}${REPORT_PREFIX}${path}`, {
            ...rest,
            credentials: "include",
            headers: { ...authHeaders(), ...(rest.headers ?? {}) },
            signal: rest.signal ? AbortSignal.any([rest.signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs),
        });
    } catch (e) {
        // 상태 코드 0 = 서버에 닿지 못함 (시간 초과 · 네트워크 끊김 · 주소 오류)
        if (e instanceof DOMException && (e.name === "TimeoutError" || e.name === "AbortError")) {
            throw new ApiError(0, "서버 응답이 너무 늦어요. 잠시 후 다시 시도해 주세요.");
        }
        throw new ApiError(0, "서버에 연결하지 못했어요. 네트워크 연결을 확인해 주세요.");
    }

    let body: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
    let parsed = true;
    try {
        body = await res.json();
    } catch {
        parsed = false; // HTML 오류 페이지 등 JSON이 아닌 응답
    }

    if (isDev && path.endsWith("/start")) console.log("[report-job] start 응답 상태 코드:", res.status);

    // 409 + 불일치 data → 항상 MismatchError (그 외 409는 아래 ApiError)
    if (res.status === 409 && body?.data && typeof body.data === "object") {
        const d = body.data;
        if (d.kind === "plan_insufficient") {
            throw new InsufficientError({
                items: Array.isArray(d.items)
                    ? d.items.map((it: { key?: unknown; label?: unknown; enough?: unknown }) => ({
                          key: String(it.key ?? ""),
                          label: String(it.label ?? ""),
                          enough: Boolean(it.enough),
                      }))
                    : [],
                financeNote: d.financeNote ?? d.finance_note ?? null,
            });
        }
        const planRegion = d.planRegion ?? d.plan_region;
        if (planRegion !== undefined) {
            throw new MismatchError({
                planRegion,
                planIndustry: d.planIndustry ?? d.plan_industry ?? "",
                analysisRegion: d.analysisRegion ?? d.analysis_region ?? "",
                analysisIndustry: d.analysisIndustry ?? d.analysis_industry ?? "",
                regionMismatch: Boolean(d.regionMismatch ?? d.region_mismatch),
                industryMismatch: Boolean(d.industryMismatch ?? d.industry_mismatch),
            });
        }
    }

    if (!res.ok) {
        const fallback = res.status >= 500
            ? "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요."
            : "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
        throw new ApiError(res.status, serverMessage(body) ?? fallback);
    }
    // 성공(2xx)인데 JSON이 아니면 서버 앞단(프록시) 문제로 본다. DELETE처럼 본문이 없어도 되는 요청은 통과시킨다
    if (!parsed && res.status !== 204 && rest.method !== "DELETE") {
        throw new ApiError(res.status, "서버 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    return body?.data as T;
}

// ─────────────────────────────────────────
// report_job API
// ─────────────────────────────────────────

// 1. 기획서 업로드 (PENDING)
export async function uploadReportFile(file: File): Promise<ReportJob> {
    const form = new FormData();
    form.append("file", file);
    return toJob(await request("/jobs", { method: "POST", body: form, timeoutMs: TIMEOUT_UPLOAD }));
}

// 2. 검토 시작 (PENDING → FILE_CHECK)
// analysisId가 있을 때만 백엔드가 지역·업종 불일치를 확인한다 (불일치면 MismatchError, force: true면 건너뜀)
// reused: 같은 파일·같은 상권으로 끝난 검토가 있어 그 결과를 그대로 받은 경우 (id는 그 검토 번호)
export type StartedReportJob = ReportJob & { areaNotices: string[]; reused: boolean };

export async function startReportJob(
    id: number,
    analysisId: number | null = null,
    force = false,
): Promise<StartedReportJob> {
    if (isDev) console.log("[report-job] start 요청 직전:", { jobId: id, analysisId, force });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d: any = await request(`/jobs/${id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId, force }),
        timeoutMs: TIMEOUT_START,
    });
    const notices = d?.areaNotices ?? d?.area_notices;
    return { ...toJob(d), areaNotices: Array.isArray(notices) ? notices : [], reused: Boolean(d?.reused) };
}

// 연결할 상권 분석의 비교 가능 여부 (GET /reports/analyses)
// comparable=false 면 매출 데이터가 없어 상권 비교(B 양식)를 만들 수 없다
export type ReportAnalysisOption = { analysisId: number; comparable: boolean; notComparableReason: string | null };

export async function getReportAnalysisOptions(): Promise<ReportAnalysisOption[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list = await request<any[] | null>("/analyses");
    return (list ?? []).map((o) => ({
        analysisId: o.analysisId ?? o.analysis_id,
        comparable: (o.comparable ?? true) !== false,
        notComparableReason: o.notComparableReason ?? o.not_comparable_reason ?? null,
    }));
}

// 안내 문구는 백엔드에 저장되지 않아서, 결과 화면에서 읽을 수 있게 sessionStorage에 잠시 보관한다
const noticeKey = (jobId: number) => `startfit_area_notices_${jobId}`;

export function saveAreaNotices(jobId: number, notices: string[]) {
    try {
        sessionStorage.setItem(noticeKey(jobId), JSON.stringify(notices));
    } catch {
        // 저장소를 못 쓰는 환경이면 안내 문구만 생략
    }
}

export function loadAreaNotices(jobId: number | null): string[] {
    if (jobId === null) return [];
    try {
        const raw = sessionStorage.getItem(noticeKey(jobId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string" && t !== "") : [];
    } catch {
        return [];
    }
}

// 3. 검토 상태 조회
export async function getReportJob(id: number, signal?: AbortSignal): Promise<ReportJob> {
    return toJob(await request(`/jobs/${id}`, { signal }));
}

// 4. 검토 요청 삭제 (PENDING · FAILED만)
export async function deleteReportJob(id: number): Promise<void> {
    await request(`/jobs/${id}`, { method: "DELETE" });
}

// 검토가 막 끝난 직후에만 결과 화면에서 안내 모달을 띄우기 위한 표시 (탭 sessionStorage, 한 번 읽으면 지워진다)
// → 기록에서 다시 열거나 새로고침, 뒤로 가기로 돌아왔을 때는 모달이 뜨지 않는다
const noticePendingKey = (jobId: number) => `startfit_notice_pending_${jobId}`;

export function markNoticePending(jobId: number) {
    try {
        sessionStorage.setItem(noticePendingKey(jobId), "1");
    } catch {
        // 저장소를 못 쓰면 모달만 생략한다
    }
}

export function consumeNoticePending(jobId: number): boolean {
    try {
        const pending = sessionStorage.getItem(noticePendingKey(jobId)) !== null;
        sessionStorage.removeItem(noticePendingKey(jobId));
        return pending;
    } catch {
        return false;
    }
}

// 5. 다시 검토하기 (FAILED → FILE_CHECK)
export async function retryReportJob(id: number): Promise<ReportJob> {
    return toJob(await request(`/jobs/${id}/retry`, { method: "POST" }));
}

// 6. 검토 보고서 PDF 다운로드 링크 (COMPLETED만, S3 임시 주소 · 1시간 유효)
export type ReportExportDownload = {
    downloadUrl: string;
    fileName: string;
    expiresIn: number;
};

export async function getReportExportUrl(id: number): Promise<ReportExportDownload> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d: any = await request(`/jobs/${id}/export`);
    if (!d || !(d.downloadUrl ?? d.download_url)) {
        throw new ApiError(0, "보고서 내려받기 주소를 받지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    return {
        downloadUrl: d.downloadUrl ?? d.download_url,
        fileName: d.fileName ?? d.file_name,
        expiresIn: d.expiresIn ?? d.expires_in,
    };
}

// 원본 기획서 파일 바이트 (DOCX 미리보기용, GET /reports/jobs/{id}/original)
export async function getReportOriginalBuffer(id: number, signal?: AbortSignal): Promise<ArrayBuffer> {
    let res: Response;
    try {
        res = await fetch(`${API_URL}${REPORT_PREFIX}/jobs/${id}/original`, {
            credentials: "include",
            headers: authHeaders(),
            signal,
        });
    } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") throw e;
        throw new ApiError(0, "원본 파일을 불러오지 못했어요.");
    }
    if (!res.ok) throw new ApiError(res.status, "원본 파일을 불러오지 못했어요.");
    return res.arrayBuffer();
}

// 7. 검토 결과 조회 (COMPLETED만) — 화면용 변환은 reportExport.ts의 getReportResult에서
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getReportResultData(id: number): Promise<any> {
    return request(`/jobs/${id}/result`);
}
