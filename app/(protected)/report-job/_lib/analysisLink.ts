// 저장된 상권 분석 목록 (기획서 검토에 연결할 결과)
// 상권 분석 API가 준비되기 전까지 USE_MOCK = true 로 둡니다.

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
export const USE_MOCK = false;

export interface SavedAnalysis {
    id: number;
    region: string; // 강남구 신사동 · 신사역 이면 골목
    industry: string; // 커피 전문점
    savedAt: string; // ISO 날짜
    score: number; // 0~100
}

const MOCK_ANALYSES: SavedAnalysis[] = [
    { id: 101, region: "강남구 신사동 · 신사역 이면 골목", industry: "커피 전문점", savedAt: "2026-11-04", score: 76 },
    { id: 102, region: "강남구 신사동 · 가로수길 메인", industry: "커피 전문점", savedAt: "2026-11-02", score: 73 },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;
const pick = (o: Raw, ...keys: string[]) => keys.map((k) => o?.[k]).find((v) => v !== undefined);

function toAnalysis(o: Raw): SavedAnalysis {
    return {
        id: pick(o, "analysisId", "analysis_id", "id"),
        region: pick(o, "region", "analysisRegion", "analysis_region", "address") ?? "-",
        industry: pick(o, "industry", "analysisIndustry", "analysis_industry") ?? "-",
        savedAt: pick(o, "savedAt", "createdAt", "analysis_created_at", "created_at") ?? "",
        score: Number(pick(o, "score", "analysisScore", "analysis_score") ?? 0),
    };
}

/** 내가 저장한 상권 분석 목록 (최신순) */
export async function getMyAnalyses(): Promise<SavedAnalysis[]> {
    if (USE_MOCK) {
        await new Promise((r) => setTimeout(r, 300));
        return MOCK_ANALYSES;
    }
    const res = await fetch(`${API_URL}/reports/analyses`, { credentials: "include" });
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