import { ApiResponseDTO } from "@/types/common/common.type";
import { NoticeDetail, NoticePage } from "@/types/notice/notice.type";

const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/notices`;

// 공지 목록 — GET /notices (상단 고정 공지가 먼저, 그다음 최신순)
export const getNoticesApi = async (page: number, size: number): Promise<ApiResponseDTO<NoticePage>> => {
    const query = new URLSearchParams({ page: String(page), size: String(size) });
    const response = await fetch(`${BASE_URL}?${query.toString()}`, { credentials: "include" });

    if (!response.ok) throw new Error("getNoticesApi fetching Error");
    const datas: ApiResponseDTO<NoticePage> = await response.json();
    return datas;
};

// 공지 상세 — GET /notices/{notice_id} (볼 때마다 조회수 +1)
export const getNoticeDetailApi = async (noticeId: number): Promise<ApiResponseDTO<NoticeDetail>> => {
    const response = await fetch(`${BASE_URL}/${noticeId}`, { credentials: "include" });

    if (!response.ok) throw new Error("getNoticeDetailApi fetching Error");
    const datas: ApiResponseDTO<NoticeDetail> = await response.json();
    return datas;
};
