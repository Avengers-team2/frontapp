// 회원 문의 (백엔드 inquiry_schema 와 맞춤)

export type InquiryType = "PAYMENT" | "SERVICE" | "ETC";
export type InquiryStatus = "WAITING" | "ANSWERED" | "CANCELED";

// 문의 유형 선택지 (화면에 보이는 순서)
export const INQUIRY_TYPES: { value: InquiryType; label: string }[] = [
    { value: "PAYMENT", label: "결제·구독" },
    { value: "SERVICE", label: "서비스 이용" },
    { value: "ETC", label: "기타" },
];

export const InquiryTypeLabel: Record<InquiryType, string> = {
    PAYMENT: "결제·구독",
    SERVICE: "서비스 이용",
    ETC: "기타",
};

export const InquiryStatusLabel: Record<InquiryStatus, string> = {
    WAITING: "답변 대기",
    ANSWERED: "답변 완료",
    CANCELED: "취소",
};

export interface InquiryCreateRequest {
    inquiry_type: InquiryType;
    inquiry_title: string;
    inquiry_content: string;
}

export interface InquiryListItem {
    inquiry_id: number;
    inquiry_type: InquiryType;
    inquiry_title: string;
    inquiry_status: InquiryStatus;
    inquiry_created_at: string;
}

export interface InquiryDetail extends InquiryListItem {
    inquiry_content: string;
    inquiry_answer: string | null;
    inquiry_answered_at: string | null;
}

export interface InquiryPage {
    total_count: number;
    total_pages: number;
    offset: number;
    limit: number;
    items: InquiryListItem[] | null;
}
