"use client"

import { getMyBookmarksApi, togglePostBookmarkApi } from "@/api/post/post.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { PostCategoryLabel } from "@/enums/post.enum";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Pagination from "../../posts/_component/Pagination";
import DeleteConfirmModal from "./DeleteConfirmModal";
import MyPageToast from "./MyPageToast";
import SelectAllBar from "./SelectAllBar";
import useToast from "./useToast";

const PAGE_SIZE = 10;

// 날짜 → "2026-11-04" 형식
const formatDate = (value: string) => {
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 관심 게시글 — 게시글 상세에서 북마크한 글 목록 (GET /post/bookmarks/me, 최근 북마크순), 체크해서 여러 건 삭제(북마크 해제)
export default function MyBookmarkedPostList() {
    const [page, setPage] = useState(1);
    const [checkedIds, setCheckedIds] = useState<number[]>([]);
    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const [isDeleteAll, setIsDeleteAll] = useState(false); // 전체 삭제로 연 팝업인지 (팝업 문구용)
    const { message, showToast } = useToast();
    const queryClient = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ["myPostBookmarks", page],
        queryFn: () => getMyBookmarksApi(page, PAGE_SIZE),
        placeholderData: keepPreviousData,
        staleTime: 0, // 상세에서 북마크를 켜고 끈 게 바로 보이도록 들어올 때마다 새로 불러오기
    });

    const pageData = data?.data;
    const posts = pageData?.items ?? [];

    // 체크 / 전체 선택 (전체 선택은 지금 페이지 기준)
    const pageIds = posts.map((post) => post.post_id);
    const allChecked = pageIds.length > 0 && pageIds.every((id) => checkedIds.includes(id));
    const toggleCheck = (id: number) => {
        setCheckedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
    }
    const toggleAll = () => setCheckedIds(allChecked ? [] : pageIds);

    // 페이지를 넘기면 선택 초기화
    const handlePageChange = (next: number) => {
        setPage(next);
        setCheckedIds([]);
    }

    // 삭제 = 북마크 해제 (휴지통 1건 / 선택 삭제 여러 건) — 해제 API가 1건씩(토글)이라 차례로 호출, 실패한 건 따로 알림
    const deleteMutation = useMutation({
        mutationFn: async (ids: number[]) => {
            let failedCount = 0;
            for (const id of ids) {
                try {
                    await togglePostBookmarkApi(id);
                } catch {
                    failedCount += 1;
                }
            }
            return { deletedCount: ids.length - failedCount, failedCount };
        },
        onSuccess: ({ deletedCount, failedCount }, ids) => {
            setDeleteTargetIds(null);
            setCheckedIds((prev) => prev.filter((v) => !ids.includes(v)));
            // 지금 페이지를 전부 지웠으면 앞 페이지로
            if (deletedCount >= posts.length && page > 1) setPage(page - 1);
            queryClient.invalidateQueries({ queryKey: ["myPostBookmarks"] });
            ids.forEach((id) => queryClient.invalidateQueries({ queryKey: ["post", id] })); // 상세의 북마크 표시도 맞추기
            if (deletedCount > 0) showToast(deletedCount === 1 ? "관심 게시글을 삭제했어요" : `관심 게시글 ${deletedCount}건을 삭제했어요`);
            if (failedCount > 0) window.alert(`${failedCount}건은 삭제하지 못했어요.`);
        },
    });

    return (
        <section>
            <MyPageToast message={message} compact  />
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
                <>
                    <SelectAllBar
                        checked={allChecked}
                        selectedCount={checkedIds.length}
                        onToggleAll={toggleAll}
                        onDeleteSelected={() => {
                            setIsDeleteAll(false);
                            setDeleteTargetIds(checkedIds);
                        }}
                        onDeleteAll={() => {
                            setIsDeleteAll(true);
                            setDeleteTargetIds(pageIds);
                        }}
                    />
                    <ul>
                        {posts.map((post) => {
                            const isChecked = checkedIds.includes(post.post_id);
                            return (
                                <li key={post.post_id} className="flex items-center gap-5 border-b border-line-light py-6 pl-4.5 pr-7.5">
                                    <label className="flex shrink-0 cursor-pointer items-center">
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => toggleCheck(post.post_id)}
                                            className="sr-only"
                                        />
                                        {isChecked ? (
                                            <span className="flex size-5.5 items-center justify-center rounded-md bg-main-dark text-sm font-bold text-white">✓</span>
                                        ) : (
                                            <span className="size-5.5 rounded-md border-[1.5px] border-[#C9D2DC] bg-white" />
                                        )}
                                    </label>
                                    <Link href={`/posts/${post.post_id}`} className="flex min-w-0 flex-1 items-center gap-4">
                                        <span className="flex h-9 shrink-0 items-center rounded-full bg-surface px-4 text-base font-medium text-ink-500">
                                            {PostCategoryLabel[post.post_category]}
                                        </span>
                                        <span className="truncate text-xl font-medium text-ink-900">{post.post_title}</span>
                                        {post.post_comment_count > 0 && (
                                            <span className="flex h-7.5 shrink-0 items-center rounded-full bg-sub-50 px-2.5 text-[15px] font-bold text-sub-700">
                                                댓글 {post.post_comment_count}
                                            </span>
                                        )}
                                    </Link>
                                    <div className="flex shrink-0 items-center gap-4 text-base text-ink-300">
                                        <span className="max-w-30 truncate">{post.user.user_nickname ?? "알 수 없음"}</span>
                                        <span>{formatDate(post.post_created_at)}</span>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTargetIds([post.post_id])}
                                            aria-label="삭제"
                                            className="text-danger"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}

            <Pagination page={page} totalPages={pageData?.total_pages} onPageChange={handlePageChange} />

            {deleteTargetIds !== null && (
                <DeleteConfirmModal
                    isPending={deleteMutation.isPending}
                    title={isDeleteAll ? `이 페이지의 관심 게시글 ${deleteTargetIds.length}건을 모두 삭제할까요?` : undefined}
                    onCancel={() => setDeleteTargetIds(null)}
                    onConfirm={() => deleteMutation.mutate(deleteTargetIds)}
                />
            )}
        </section>
    );
}
