// 저장된 상권 분석 목록 (기획서 검토에 연결할 결과)

import { getMySavedAnalysesApi, type MySavedAnalysisItem } from "@/app/(protected)/my-page/_lib/myAnalysis.api";
import { getReportAnalysisOptions } from "./reportJob";

export interface SavedAnalysis {
    id: number; // analysis_id (검토 시작 API에 넘기는 값)
    inputId: number; // input_id (분석 결과 화면 주소의 번호, ?analysis= 와 비교)
    title: string; // 가로수길 · 양식음식점
    region: string; // 강남구 신사동
    regionDetail: string; // 가로수길
    industryCode: string; // CS100004
    industryName: string; // 양식음식점
    savedAt: string; // ISO 날짜
    score: number | null; // 0~100 (반올림한 정수, 점수가 없으면 null)
    comparable: boolean; // false 면 매출 데이터가 없어 상권 비교를 할 수 없음 (모르면 true)
    notComparableReason: string | null; // 비교할 수 없는 이유
}

// 점수는 상권 분석 화면처럼 반올림한 정수로 보여 준다 (63.4 → 63). 없거나 숫자가 아니면 0이 아니라 null
function toScore(v: unknown): number | null {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n) : null;
}

// 마이페이지 '내 분석' 한 줄 → 기획서 연결용 형태
function toAnalysis(o: MySavedAnalysisItem): SavedAnalysis {
    return {
        id: o.analysis_id,
        inputId: o.input_id,
        title: o.label,
        region: o.summary,
        regionDetail: "",
        industryName: o.summary?.split(" · ")[1] || "-",
        industryCode: "",
        savedAt: o.analyzed_at ?? "",
        score: toScore(o.total_score),
        comparable: true,
        notComparableReason: null,
    };
}

/** 내가 저장한 상권 분석 전체 (마이페이지 '내 분석'과 같은 목록, 저장일 최신순) */
export async function getMyAnalyses(): Promise<SavedAnalysis[]> {
    try {
        // 비교 가능 여부는 따로 받는다. 못 받아도 목록은 그대로 보여 주고 모두 '비교 가능'으로 둔다 (시작할 때 서버가 다시 확인)
        const [body, options] = await Promise.all([getMySavedAnalysesApi(), getReportAnalysisOptions().catch(() => [])]);
        if (body.success === false) throw new Error();
        const byId = new Map(options.map((o) => [o.analysisId, o]));
        const list = (body.data ?? []).map(toAnalysis).map((a) => {
            const option = byId.get(a.id);
            return option ? { ...a, comparable: option.comparable, notComparableReason: option.notComparableReason } : a;
        });
        return list.sort((a, b) => (Date.parse(b.savedAt) || 0) - (Date.parse(a.savedAt) || 0));
    } catch {
        throw new Error("상권 분석 목록을 불러오지 못했어요. 네트워크 연결을 확인해 주세요.");
    }
}

/** 2026.11.04 형식 */
export function formatSavedDate(iso: string): string {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}