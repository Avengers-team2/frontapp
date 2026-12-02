// 관리자 화면에서 쓰는 타입 (백엔드 admin_*_schema 와 맞춤)

export interface PageResponse<T> {
    total_count: number;
    total_pages: number;
    offset: number;
    limit: number;
    items: T[] | null;
}

export interface UserSummary {
    user_id: number;
    user_nickname: string | null;
}

export interface AdminSummary {
    admin_id: number;
    admin_name: string;
}

// ----- 관리자 계정 -----
export interface AdminLoginRequest {
    admin_login_id: string;
    admin_password: string;
}

export interface AdminMe {
    admin_id: number;
    admin_login_id: string;
    admin_name: string;
    admin_last_login_at: string | null;
}

// ----- 글 관리 · 신고 -----
export type PostReportReason = "SPAM" | "ABUSE" | "ADULT" | "PRIVACY" | "ETC";
export type PostReportStatus = "PENDING" | "RESOLVED" | "REJECTED";

export const PostReportReasonLabel: Record<PostReportReason, string> = {
    SPAM: "스팸·광고",
    ABUSE: "욕설·비방",
    ADULT: "음란·선정적인 내용",
    PRIVACY: "개인정보 노출",
    ETC: "기타",
};

export const PostReportStatusLabel: Record<PostReportStatus, string> = {
    PENDING: "처리 대기",
    RESOLVED: "처리 완료",
    REJECTED: "반려",
};

export interface AdminPostListItem {
    post_id: number;
    post_category: string;
    post_title: string;
    post_view_count: number | null;
    post_created_at: string;
    user: UserSummary;
    report_count: number;
    pending_report_count: number;
}

export interface AdminPostReport {
    post_report_id: number;
    post_id: number;
    post_report_reason: PostReportReason;
    post_report_status: PostReportStatus;
    post_report_created_at: string;
    post_report_detail: string | null;
    post_report_processed_at: string | null;
    user: UserSummary;
    post: { post_id: number; post_title: string };
    processed_admin: AdminSummary | null;
}

// ----- 문의 -----
export type InquiryType = "PAYMENT" | "SERVICE" | "ETC";
export type InquiryStatus = "WAITING" | "ANSWERED";

export const InquiryTypeLabel: Record<InquiryType, string> = {
    PAYMENT: "결제·구독",
    SERVICE: "서비스 이용",
    ETC: "기타",
};

export const InquiryStatusLabel: Record<InquiryStatus, string> = {
    WAITING: "답변 대기",
    ANSWERED: "답변 완료",
};

export interface AdminInquiryListItem {
    inquiry_id: number;
    inquiry_type: InquiryType;
    inquiry_title: string;
    inquiry_status: InquiryStatus;
    inquiry_created_at: string;
    user: UserSummary;
}

export interface AdminInquiryDetail extends AdminInquiryListItem {
    inquiry_content: string;
    inquiry_answer: string | null;
    inquiry_answered_at: string | null;
    answered_admin: AdminSummary | null;
}

// ----- 결제 -----
export type PaymentStatus = "READY" | "PAID" | "FAILED" | "CANCELED";

export const PaymentStatusLabel: Record<PaymentStatus, string> = {
    READY: "결제 대기",
    PAID: "결제 완료",
    FAILED: "결제 실패",
    CANCELED: "결제 취소",
};

export interface AdminPayment {
    payment_id: number;
    subscription_id: number;
    payment_order_id: string;
    payment_amount: number;
    payment_status: PaymentStatus;
    payment_method: string | null;
    payment_paid_at: string;
    payment_created_at: string | null;
    user: { user_id: number; user_nickname: string | null; user_email: string };
}

// ----- 공지 -----
export interface AdminNoticeListItem {
    notice_id: number;
    notice_title: string;
    notice_is_pinned: boolean;
    notice_view_count: number;
    notice_created_at: string;
}

export interface AdminNoticeDetail extends AdminNoticeListItem {
    notice_content: string;
    notice_updated_at: string | null;
}

export interface NoticeSaveRequest {
    notice_title: string;
    notice_content: string;
    notice_is_pinned: boolean;
}
