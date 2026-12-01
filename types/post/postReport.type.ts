// 게시글 신고 (백엔드 post_report_schema 와 맞춤)

export type PostReportReason = "SPAM" | "ABUSE" | "ADULT" | "PRIVACY" | "ETC";

// 신고 사유 선택지 (화면에 보이는 순서)
export const POST_REPORT_REASONS: { value: PostReportReason; label: string }[] = [
    { value: "SPAM", label: "스팸·광고" },
    { value: "ABUSE", label: "욕설·비방" },
    { value: "ADULT", label: "음란·선정적인 내용" },
    { value: "PRIVACY", label: "개인정보 노출" },
    { value: "ETC", label: "기타" },
];

export interface PostReportRequest {
    post_report_reason: PostReportReason;
    post_report_detail?: string | null;
}

export interface PostReportResponse {
    post_report_id: number;
    post_id: number;
    post_report_reason: PostReportReason;
    post_report_status: "PENDING" | "RESOLVED" | "REJECTED";
    post_report_created_at: string;
}
