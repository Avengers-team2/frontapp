import { ApiResponseDTO } from "@/types/common/common.type";
import { InquiryCreateRequest, InquiryDetail, InquiryPage } from "@/types/inquiry/inquiry.type";

const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/inquiries`;

// 실패하면 백엔드 메시지를 에러로 넘김
const readResponse = async <T>(response: Response, fallback: string): Promise<ApiResponseDTO<T>> => {
    const datas = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(typeof datas?.detail === "string" ? datas.detail : fallback);
    }
    return datas as ApiResponseDTO<T>;
};

// 문의 작성 — POST /inquiries
export const createInquiryApi = async (body: InquiryCreateRequest): Promise<ApiResponseDTO<number>> => {
    const response = await fetch(BASE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
    });
    return readResponse<number>(response, "문의 등록에 실패했어요.");
};

// 내 문의 목록 — GET /inquiries/me
export const getMyInquiriesApi = async (page: number, size: number): Promise<ApiResponseDTO<InquiryPage>> => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await fetch(`${BASE_URL}/me?${query.toString()}`, { credentials: "include" });
    return readResponse<InquiryPage>(response, "문의 내역을 불러오지 못했어요.");
};

// 내 문의 상세 (답변 포함) — GET /inquiries/{inquiry_id}
export const getMyInquiryApi = async (inquiryId: number): Promise<ApiResponseDTO<InquiryDetail>> => {
    const response = await fetch(`${BASE_URL}/${inquiryId}`, { credentials: "include" });
    return readResponse<InquiryDetail>(response, "문의를 불러오지 못했어요.");
};

// 내 문의 취소 (답변 대기 중일 때만) — PATCH /inquiries/{inquiry_id}/cancel
export const cancelMyInquiryApi = async (inquiryId: number): Promise<ApiResponseDTO<null>> => {
    const response = await fetch(`${BASE_URL}/${inquiryId}/cancel`, {
        method: "PATCH",
        credentials: "include",
    });
    return readResponse<null>(response, "문의를 취소하지 못했어요.");
};
