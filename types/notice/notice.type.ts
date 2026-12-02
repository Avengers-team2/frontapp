// 회원용 공지 (백엔드 notice_schema 와 맞춤)

export interface NoticeListItem {
    notice_id: number;
    notice_title: string;
    notice_is_pinned: boolean;
    notice_view_count: number;
    notice_created_at: string;
}

export interface NoticeDetail extends NoticeListItem {
    notice_content: string;
    notice_updated_at: string | null;
}

export interface NoticePage {
    total_count: number;
    total_pages: number;
    offset: number;
    limit: number;
    items: NoticeListItem[] | null;
}
