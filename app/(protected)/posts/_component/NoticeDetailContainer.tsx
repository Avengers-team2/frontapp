"use client"

import { getNoticeDetailApi } from "@/api/notice/notice.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { PostCategory } from "@/enums/post.enum";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import Link from "next/link";
import { use, useState } from "react";
import MyPageToast from "../../my-page/_component/MyPageToast";
import useToast from "../../my-page/_component/useToast";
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
    const [copied, setCopied] = useState(false)
    const { message: toastMessage, showToast } = useToast() // 화면 위 알림 (게시글 상세와 같은 모양)

    const { data, isLoading, error } = useQuery({
        queryKey: ["notice", noticeId],
        queryFn: () => getNoticeDetailApi(noticeId),
        enabled: Number.isFinite(noticeId),
    });
    const notice = data?.data ?? undefined;

    if (isLoading) return <Loading />
    if (error || !notice) return <ErrorComponent />

    // 공유 버튼 클릭 → 현재 주소 복사 (게시글 상세와 같은 동작)
    const handleShareClick = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            showToast("링크가 복사됐어요");
        } catch (err) {
            console.error(err);
        }
    }

    const pillClass = "flex items-center gap-1 whitespace-pre rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)] transition-colors hover:bg-surface";

    return (
        <main className="mx-auto w-[90%] max-w-360 pb-16 pt-20">
            <MyPageToast message={toastMessage} compact />

            <Link href="/posts" className="mt-7 ml-12 inline-block whitespace-pre text-base font-medium text-ink-500">{"←  목록으로"}</Link>

            <article className="px-10.5">
                {/* 헤더 (게시글 상세 헤더와 같은 모양: 제목 → 작성자·작성일시·조회 / 분류 배지) */}
                <div className="border-b border-[#CFE9E4] bg-white px-5 pb-5 pt-5">
                    <h1 className="min-w-0 text-3xl font-bold text-ink-900">{notice.notice_title}</h1>

                    <div className="mt-5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="flex size-11.25 shrink-0 items-center justify-center rounded-full bg-main-dark text-sm font-bold text-white">S</div>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-[17px] font-bold text-ink-900">관리자</p>
                                <p className="whitespace-pre text-[15px] text-ink-400">
                                    {`${formatDateTime(notice.notice_created_at)}  ·  조회 ${notice.notice_view_count.toLocaleString()}`}
                                </p>
                            </div>
                        </div>
                        <div className="shrink-0">
                            <PostCategoryBadge category={PostCategory.NOTICE} size="md" />
                        </div>
                    </div>
                </div>

                <div className="mt-11.25 p-5.25 text-lg leading-[1.75] text-ink-500">
                    <PostContent content={notice.notice_content} />
                </div>

                {/* 공유 (게시글 상세의 공감·북마크·공유 줄과 같은 위치) */}
                <div className="mt-6.75 flex items-center justify-end gap-2">
                    <button type="button" onClick={handleShareClick} className={pillClass}>
                        <Send className="size-4" />
                        {copied ? "링크 복사됨" : "공유"}
                    </button>
                </div>
            </article>
        </main>
    );
}
