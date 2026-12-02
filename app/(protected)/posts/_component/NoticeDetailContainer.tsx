"use client"

import { getNoticeDetailApi } from "@/api/notice/notice.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { PostCategory } from "@/enums/post.enum";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { use } from "react";
import PostCategoryBadge from "./PostCategoryBadge";
import PostContent from "./PostContent";

interface NoticeDetailContainerProps {
    params: Promise<{id: string}>;
}

// 날짜 → "2026.11.04 14:20" 형식
const formatDateTime = (value: string) => {
    const d = new Date(value);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 공지 상세 (게시글 상세와 같은 모양, 공감·댓글·신고 없음)
export default function NoticeDetailContainer({params}: NoticeDetailContainerProps) {
    const { id } = use(params);
    const noticeId = Number(id);

    const { data, isLoading, error } = useQuery({
        queryKey: ["notice", noticeId],
        queryFn: () => getNoticeDetailApi(noticeId),
        enabled: Number.isFinite(noticeId),
    });
    const notice = data?.data ?? undefined;

    if (isLoading) return <Loading />
    if (error || !notice) return <ErrorComponent />

    return (
        <main className="mx-auto w-[90%] max-w-[1440px] pb-50 pt-43">
            <section className="border-b border-ink-900 pb-6.5">
                <p className="text-lg leading-[1.6] text-ink-400">홈 › 게시판 › 공지</p>
            </section>

            <Link href="/posts" className="mt-11 inline-block whitespace-pre text-base font-medium text-ink-500">{"←  목록으로"}</Link>

            <article className="mt-15.75 px-10.5">
                <div className="rounded-xl border border-[#CFE9E4] bg-white px-5 pb-7 pt-5">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="flex size-11.25 shrink-0 items-center justify-center rounded-full bg-main-dark text-sm font-bold text-white">S</div>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-[17px] font-bold text-ink-900">관리자</p>
                                <p className="whitespace-pre text-[15px] text-ink-400">
                                    {`${formatDateTime(notice.notice_created_at)}  ·  조회 ${notice.notice_view_count.toLocaleString()}`}
                                </p>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.25 pt-1.25">
                            <PostCategoryBadge category={PostCategory.NOTICE} size="md" />
                        </div>
                    </div>

                    <h1 className="mt-8.5 text-3xl font-bold text-ink-900">{notice.notice_title}</h1>
                </div>

                <div className="mt-11.25 p-5.25 text-lg leading-[1.75] text-ink-500">
                    <PostContent content={notice.notice_content} />
                </div>
            </article>
        </main>
    );
}
