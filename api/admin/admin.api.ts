import { ApiResponseDTO } from "@/types/common/common.type";
import {
    AdminInquiryDetail,
    AdminLog,
    AdminLogAction,
    AdminInquiryListItem,
    AdminLoginRequest,
    AdminMe,
    AdminNoticeDetail,
    AdminNoticeListItem,
    AdminPayment,
    AdminPostListItem,
    AdminPostReport,
    InquiryStatus,
    NoticeSaveRequest,
    PageResponse,
    PaymentStatus,
    PostReportStatus,
    SanctionState,
    SanctionStatusFilter,
    SanctionUserDetail,
    SanctionUserListItem,
    WarningResult,
} from "@/types/admin/admin.type";

const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/admin`;

// 실패 응답의 상태 코드(401 등)와 백엔드 detail 메시지를 같이 넘기는 에러
export class AdminApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

// 관리자 API 공통 요청 (쿠키 포함)
async function request<T>(path: string, init?: RequestInit): Promise<ApiResponseDTO<T>> {
    const response = await fetch(`${BASE_URL}${path}`, {
        credentials: "include",
        ...init,
        headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });

    const body = await response.json().catch(() => null);
    if (!response.ok) {
        const detail = typeof body?.detail === "string" ? body.detail : "요청에 실패했습니다.";
        throw new AdminApiError(response.status, detail);
    }
    return body as ApiResponseDTO<T>;
}

// 값이 있는 것만 쿼리스트링으로
const toQuery = (params: Record<string, string | number | boolean | undefined | null>) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") query.append(key, String(value));
    });
    return query.toString();
};

// ----- 관리자 계정 -----
export const adminLoginApi = (body: AdminLoginRequest) =>
    request<null>("/login", { method: "POST", body: JSON.stringify(body) });

export const adminLogoutApi = () => request<null>("/logout", { method: "POST" });

export const getAdminMeApi = () => request<AdminMe>("/me");

// ----- 글 관리 · 신고 -----
export const getAdminPostsApi = (params: { page: number; size: number; reported?: boolean; keyword?: string }) =>
    request<PageResponse<AdminPostListItem>>(`/posts?${toQuery(params)}`);

export const getAdminReportsApi = (params: {
    page: number;
    size: number;
    status?: PostReportStatus;
    post_id?: number;
}) => request<PageResponse<AdminPostReport>>(`/posts/reports?${toQuery(params)}`);

export const processAdminReportApi = (reportId: number, status: Exclude<PostReportStatus, "PENDING">) =>
    request<AdminPostReport>(`/posts/reports/${reportId}`, {
        method: "PATCH",
        body: JSON.stringify({ post_report_status: status }),
    });

export const deleteAdminPostApi = (postId: number) =>
    request<number>(`/posts/${postId}`, { method: "DELETE" });

// 글 작성자에게 경고 (같은 글로는 1번만)
export const warnAdminPostAuthorApi = (postId: number, reason: string) =>
    request<WarningResult>(`/posts/${postId}/warnings`, {
        method: "POST",
        body: JSON.stringify({ warning_reason: reason }),
    });

// ----- 제재 회원 (경고·정지) -----
export const getAdminSanctionsApi = (params: {
    page: number;
    size: number;
    status?: SanctionStatusFilter;
    keyword?: string;
}) => request<PageResponse<SanctionUserListItem>>(`/sanctions?${toQuery(params)}`);

export const getAdminSanctionApi = (userId: number) => request<SanctionUserDetail>(`/sanctions/${userId}`);

export const releaseAdminSanctionApi = (userId: number, reason: string) =>
    request<SanctionState>(`/sanctions/${userId}/release`, {
        method: "POST",
        body: JSON.stringify({ release_reason: reason }),
    });

export const cancelAdminWarningApi = (userId: number, warningId: number, reason: string) =>
    request<SanctionState>(`/sanctions/${userId}/warnings/${warningId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ cancel_reason: reason }),
    });

// ----- 문의 -----
export const getAdminInquiriesApi = (params: {
    page: number;
    size: number;
    status?: InquiryStatus;
    keyword?: string;
}) => request<PageResponse<AdminInquiryListItem>>(`/inquiries?${toQuery(params)}`);

export const getAdminInquiryApi = (inquiryId: number) => request<AdminInquiryDetail>(`/inquiries/${inquiryId}`);

export const answerAdminInquiryApi = (inquiryId: number, answer: string) =>
    request<null>(`/inquiries/${inquiryId}/answer`, {
        method: "PUT",
        body: JSON.stringify({ inquiry_answer: answer }),
    });

// ----- 결제 -----
export const getAdminPaymentsApi = (params: {
    page: number;
    size: number;
    status?: PaymentStatus;
    keyword?: string;
}) => request<PageResponse<AdminPayment>>(`/payments?${toQuery(params)}`);

// ----- 작업 기록 -----
export const getAdminLogsApi = (params: { page: number; size: number; action?: AdminLogAction }) =>
    request<PageResponse<AdminLog>>(`/logs?${toQuery(params)}`);

// ----- 공지 -----
export const getAdminNoticesApi = (params: { page: number; size: number; keyword?: string }) =>
    request<PageResponse<AdminNoticeListItem>>(`/notices?${toQuery(params)}`);

export const getAdminNoticeApi = (noticeId: number) => request<AdminNoticeDetail>(`/notices/${noticeId}`);

export const createAdminNoticeApi = (body: NoticeSaveRequest) =>
    request<number>("/notices", { method: "POST", body: JSON.stringify(body) });

export const updateAdminNoticeApi = (noticeId: number, body: NoticeSaveRequest) =>
    request<null>(`/notices/${noticeId}`, { method: "PUT", body: JSON.stringify(body) });

export const deleteAdminNoticeApi = (noticeId: number) =>
    request<null>(`/notices/${noticeId}`, { method: "DELETE" });
