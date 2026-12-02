import { PostCategory } from "@/enums/post.enum";
import { NoticeListItem } from "@/types/notice/notice.type";
import Link from "next/link";
import PostCategoryBadge from "./PostCategoryBadge";

interface NoticeRowProps {
    notice: NoticeListItem;
}

// 날짜 → "11.04" 형식
const formatDate = (value: string) => {
    const d = new Date(value);
    return `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

// 게시판 목록 맨 위에 보이는 공지 한 줄 (게시글 줄과 같은 모양, 공지 배지 + 굵은 제목)
export default function NoticeRow({notice}: NoticeRowProps) {
    return (
        <Link href={`/posts/notice/${notice.notice_id}`} className="flex items-center justify-between gap-4 bg-[#F8F9FF] px-6.75 py-5">
            <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex w-26 shrink-0 justify-center">
                    <PostCategoryBadge category={PostCategory.NOTICE} />
                </div>
                <p className="truncate text-[17px] font-semibold text-ink-900">{notice.notice_title}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2.25 text-center text-[15px] text-ink-300">
                <p className="w-28 truncate">관리자</p>
                <p className="w-14.5">{formatDate(notice.notice_created_at)}</p>
                <p className="w-14.5">{notice.notice_view_count.toLocaleString()}</p>
            </div>
        </Link>
    );
}
