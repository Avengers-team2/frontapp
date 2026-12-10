"use client"

import { deletePostApi, getMyPostsApi } from "@/api/post/post.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { PostCategoryLabel } from "@/enums/post.enum";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Pagination from "../../posts/_component/Pagination";
import DeleteConfirmModal from "./DeleteConfirmModal";
import MyPageListHeader from "./MyPageListHeader";
import MyPageToast from "./MyPageToast";
import SelectAllBar from "./SelectAllBar";
import useToast from "./useToast";

const PAGE_SIZE = 10;

// 날짜 → "2026-11-04" 형식
const formatDate = (value: string) => {
    const d = new Date(value);
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${month}-${day}`;
}

// 내가 쓴 글 — 마이페이지 목록 스타일 (GET /post/me, 검색은 백엔드 keyword), 체크해서 여러 건 삭제
export default function MyPostList() {
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");
    const [checkedIds, setCheckedIds] = useState<number[]>([]);
    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const [isDeleteAll, setIsDeleteAll] = useState(false); // 전체 삭제로 연 팝업인지 (팝업 문구용)
    const { message, showToast } = useToast();
    const queryClient = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ["myPosts", page, keyword],
        queryFn: () => getMyPostsApi(page, PAGE_SIZE, keyword || undefined),
        placeholderData: keepPreviousData,
        staleTime: 0, // 글쓰기는 게시판에서 하므로 들어올 때마다 새로 불러오기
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

    // 검색하면 1페이지로 (선택 초기화)
    const handleSearch = (next: string) => {
        setKeyword(next);
        setPage(1);
        setCheckedIds([]);
    }

    // 페이지를 넘기면 선택 초기화
    const handlePageChange = (next: number) => {
        setPage(next);
        setCheckedIds([]);
    }

    // 삭제 (휴지통 1건 / 선택 삭제 여러 건) — 삭제 API가 1건씩이라 차례로 호출, 실패한 건 따로 알림
    const deleteMutation = useMutation({
        mutationFn: async (ids: number[]) => {
            let failedCount = 0;
            for (const id of ids) {
                try {
                    await deletePostApi(id);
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
            queryClient.invalidateQueries({ queryKey: ["myPosts"] });
            queryClient.invalidateQueries({ queryKey: ["myPostsPreview"] });
            queryClient.invalidateQueries({ queryKey: ["myPostsCount"] });
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            if (deletedCount > 0) showToast(deletedCount === 1 ? "글을 삭제했어요" : `글 ${deletedCount}건을 삭제했어요`);
            if (failedCount > 0) window.alert(`${failedCount}건은 삭제하지 못했어요.`);
        },
    });

    return (
        <section>
            <MyPageToast message={message} compact />
            <MyPageListHeader total={pageData?.total_count ?? 0} placeholder="내가 쓴 글을 검색해 주세요" onSearch={handleSearch} />

            <div className="mt-6 h-0.5 bg-sub" />

            {isLoading ? (
                <Loading />
            ) : error ? (
                <ErrorComponent />
            ) : posts.length === 0 ? (
                <p className="py-20 text-center text-lg text-ink-300">작성한 글이 없어요.</p>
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
                                    <div className="flex shrink-0 items-center gap-4">
                                        <span className="text-base text-ink-300">{formatDate(post.post_created_at)}</span>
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
                    title={isDeleteAll ? `이 페이지의 글 ${deleteTargetIds.length}건을 모두 삭제할까요?` : undefined}
                    onCancel={() => setDeleteTargetIds(null)}
                    onConfirm={() => deleteMutation.mutate(deleteTargetIds)}
                />
            )}
        </section>
    );
}
