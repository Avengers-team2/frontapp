"use client";

import { getAdminNoticeApi } from "@/api/admin/admin.api";
import { useQuery } from "@tanstack/react-query";
import { use } from "react";
import { errorText } from "../../../_component/AdminUi";
import NoticeForm from "./NoticeForm";

// 공지 수정: 기존 내용을 불러와서 폼에 채운다
export default function NoticeEditContainer({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const noticeId = Number(id);

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "notice", noticeId],
        queryFn: () => getAdminNoticeApi(noticeId),
        enabled: Number.isFinite(noticeId),
    });

    if (isPending) return <p className="text-sm text-[#6B7280]">불러오는 중...</p>;
    if (isError || !data?.data) return <p className="text-sm text-[#E5484D]">{errorText(error)}</p>;

    const notice = data.data;
    return (
        <NoticeForm
            key={notice.notice_id}
            noticeId={notice.notice_id}
            initial={{
                notice_title: notice.notice_title,
                notice_content: notice.notice_content,
                notice_is_pinned: notice.notice_is_pinned,
            }}
        />
    );
}
