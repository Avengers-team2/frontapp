import { ApiResponseDTO } from "@/types/common/common.type";
import { MySanction } from "@/types/sanction/sanction.type";

const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/sanctions`;

// 내 정지 상태 — GET /sanctions/me (게시판 글쓰기 버튼 누를 때 확인)
export const getMySanctionApi = async (): Promise<ApiResponseDTO<MySanction>> => {
    const response = await fetch(`${BASE_URL}/me`, { credentials: "include" });
    const datas = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(typeof datas?.detail === "string" ? datas.detail : "정지 상태를 확인하지 못했어요.");
    }
    return datas as ApiResponseDTO<MySanction>;
};
