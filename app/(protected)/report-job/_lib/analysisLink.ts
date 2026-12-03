// 저장된 상권 분석 목록 (기획서 검토에 연결할 결과)

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export interface SavedAnalysis {
    id: number;
    title: string; // 가로수길 · 양식음식점
    region: string; // 강남구 신사동
    regionDetail: string; // 가로수길
    industryCode: string; // CS100004
    industryName: string; // 양식음식점
    savedAt: string; // ISO 날짜
    score: number | null; // 0~100 (반올림한 정수, 점수가 없으면 null)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;
const pick = (o: Raw, ...keys: string[]) => keys.map((k) => o?.[k]).find((v) => v !== undefined);

// 점수는 상권 분석 화면처럼 반올림한 정수로 보여 준다 (63.4 → 63). 없거나 숫자가 아니면 0이 아니라 null
function toScore(v: unknown): number | null {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : null;
}

function toAnalysis(o: Raw): SavedAnalysis {
    const region = pick(o, "region", "analysisRegion", "analysis_region", "address") ?? "-";
    const regionDetail = pick(o, "regionDetail", "region_detail") ?? "";
    const industryName = pick(o, "industryName", "industry_name", "industry", "analysisIndustry", "analysis_industry") ?? "-";
    return {
        id: pick(o, "analysisId", "analysis_id", "id"),
        title: pick(o, "title") ?? [regionDetail || region, industryName].join(" · "),
        region,
        regionDetail,
        industryCode: pick(o, "industryCode", "industry_code") ?? "",
        industryName,
        savedAt: pick(o, "savedAt", "createdAt", "analysis_created_at", "created_at") ?? "",
        score: toScore(pick(o, "score", "analysisScore", "analysis_score")),
    };
}

/** 내가 저장한 상권 분석 목록 (최신순) */
export async function getMyAnalyses(): Promise<SavedAnalysis[]> {
    let res: Response;
    try {
        res = await fetch(`${API_URL}/reports/analyses`, { credentials: "include", signal: AbortSignal.timeout(20_000) });
    } catch {
        throw new Error("상권 분석 목록을 불러오지 못했어요. 네트워크 연결을 확인해 주세요.");
    }
    const body = await res.json().catch(() => null);
    if (!res.ok || body?.success === false) throw new Error(body?.message ?? "상권 분석 목록을 불러오지 못했어요.");
    const list: Raw[] = Array.isArray(body?.data) ? body.data : body?.data?.items ?? [];
    return list.map(toAnalysis);
}

/** 2026.11.04 형식 */
export function formatSavedDate(iso: string): string {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}