import { ApiResponseDTO } from "@/types/common/common.type";

// 내 분석 조건 목록 한 줄 (GET /analyses/me, 최근 10개까지만 옴)
// TODO: 분석 담당자가 api/analysis/analysis.api.ts에 같은 함수를 만들면 그걸로 교체
export interface MyAnalysisItem {
    input_id: number;
    label: string;   // 예: "신사동 가로수길 · 커피 전문점"
    summary: string; // 예: "강남구 · 커피 전문점 · 창업 준비"
}

// 내 분석 목록 — 로그인한 본인 것만
export const getMyAnalysesApi = async (): Promise<ApiResponseDTO<MyAnalysisItem[]>> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/analyses/me`, {
        credentials: "include"
    });

    if (!response.ok) throw new Error("getMyAnalysesApi fetching Error");
    const datas: ApiResponseDTO<MyAnalysisItem[]> = await response.json();
    return datas;
};

// 저장한 분석 목록 쿼리 키 (마이페이지 '내 분석' 화면)
export const MY_SAVED_ANALYSES_QUERY_KEY = "mySavedAnalyses";

// 저장한 분석 한 줄 (GET /analyses/saved)
export interface MySavedAnalysisItem {
    input_id: number;
    analysis_id: number;
    label: string;
    summary: string;
    total_score: number | null;
    predicted_sales: number | null;
    predict_quarter: string | null;
    analyzed_at: string | null;
    // 결과 화면 링크 쿼리용 (area·areaName·industry·industryCode)
    trdar_cd: string | null;
    area_name: string | null;
    industry_code: string | null;
    industry_name: string | null;
}

// 저장한 분석 목록 — 로그인한 본인 것만
export const getMySavedAnalysesApi = async (): Promise<ApiResponseDTO<MySavedAnalysisItem[]>> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/analyses/saved`, {
        credentials: "include"
    });

    if (!response.ok) throw new Error("getMySavedAnalysesApi fetching Error");
    const datas: ApiResponseDTO<MySavedAnalysisItem[]> = await response.json();
    return datas;
};

// 저장한 분석 삭제 (DELETE /analyses/saved) — 저장 목록에서만 빠지고 분석 기록은 남음
export const deleteSavedAnalysesApi = async (inputIds: number[]): Promise<ApiResponseDTO<{ deleted_input_ids: number[] }>> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/analyses/saved`, {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input_ids: inputIds })
    });

    if (!response.ok) throw new Error("저장한 분석을 삭제하지 못했어요.");
    const datas: ApiResponseDTO<{ deleted_input_ids: number[] }> = await response.json();
    return datas;
};
