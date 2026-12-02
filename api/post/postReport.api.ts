import { ApiResponseDTO } from "@/types/common/common.type";
import { PostReportRequest, PostReportResponse } from "@/types/post/postReport.type";

const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/post`;

// 게시글 신고 — POST /post/{post_id}/report
// 실패하면 백엔드 메시지(이미 신고한 글, 본인 글 등)를 그대로 에러로 넘김
export const reportPostApi = async (
    postId: number,
    body: PostReportRequest
): Promise<ApiResponseDTO<PostReportResponse>> => {
    const response = await fetch(`${BASE_URL}/${postId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
    });

    const datas = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(typeof datas?.detail === "string" ? datas.detail : "신고에 실패했어요. 잠시 후 다시 시도해 주세요.");
    }
    return datas as ApiResponseDTO<PostReportResponse>;
};
