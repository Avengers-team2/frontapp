"use client"

import { getMyBookmarksApi } from "@/api/post/post.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { PostCategoryLabel } from "@/enums/post.enum";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import Pagination from "../../posts/_component/Pagination";

const PAGE_SIZE = 10;

// 날짜 → "2026-11-04" 형식
const formatDate = (value: string) => {
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 관심 게시글 — 게시글 상세에서 북마크한 글 목록 (GET /post/bookmarks/me, 최근 북마크순)
export default function MyBookmarkedPostList() {
    const [page, setPage] = useState(1);

    const { data, isLoading, error } = useQuery({
        queryKey: ["myPostBookmarks", page],
        queryFn: () => getMyBookmarksApi(page, PAGE_SIZE),
        placeholderData: keepPreviousData,
        staleTime: 0, // 상세에서 북마크를 켜고 끈 게 바로 보이도록 들어올 때마다 새로 불러오기
    });

    const pageData = data?.data;
    const posts = pageData?.items ?? [];

    return (
        <section>
            <div className="flex h-15 items-center">
                <p className="text-[22px] font-bold text-ink-900">총 : {pageData?.total_count ?? 0}건</p>
            </div>

            <div className="mt-6 h-0.5 bg-sub" />

            {isLoading ? (
                <Loading />
            ) : error ? (
                <ErrorComponent />
            ) : posts.length === 0 ? (
                <p className="py-20 text-center text-lg text-ink-300">북마크한 글이 없어요. 게시글 상세에서 북마크를 눌러 보세요.</p>
            ) : (
                <ul>
                    {posts.map((post) => (
                        <li key={post.post_id} className="border-b border-line-light">
                            <Link href={`/posts/${post.post_id}`} className="flex items-center justify-between py-6 pl-4.5 pr-7.5">
                                <span className="flex min-w-0 items-center gap-4">
                                    <span className="flex h-9 shrink-0 items-center rounded-full bg-surface px-4 text-base font-medium text-ink-500">
                                        {PostCategoryLabel[post.post_category]}
                                    </span>
                                    <span className="truncate text-xl font-medium text-ink-900">{post.post_title}</span>
                                    {post.post_comment_count > 0 && (
                                        <span className="flex h-7.5 shrink-0 items-center rounded-full bg-sub-50 px-2.5 text-[15px] font-bold text-sub-700">
                                            댓글 {post.post_comment_count}
                                        </span>
                                    )}
                                </span>
                                <span className="flex shrink-0 items-center gap-5 text-base text-ink-300">
                                    <span className="max-w-30 truncate">{post.user.user_nickname ?? "알 수 없음"}</span>
                                    <span>{formatDate(post.post_created_at)}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={pageData?.total_pages} onPageChange={setPage} />
        </section>
    );
}
