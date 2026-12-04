"use client";

import { getAdminNoticesApi, getAdminPostsApi } from "@/api/admin/admin.api";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
    AdminCard,
    AdminPageHeader,
    AdminPagination,
    AdminSearch,
    AdminTable,
    AdminTabs,
    StatusBadge,
    TableMessage,
    errorText,
    formatDate,
    primaryButtonClass,
    tdClass,
} from "../../../_component/AdminUi";
import PostManageModal from "./PostManageModal";

type Tab = "ALL" | "REPORTED" | "NOTICE";
const TABS: { value: Tab; label: string }[] = [
    { value: "ALL", label: "전체" },
    { value: "REPORTED", label: "신고된 글" },
    { value: "NOTICE", label: "공지" },
];
const SIZE = 10;
const HEADERS = ["번호", "제목", "작성자", "작성일", "신고", "상태", "관리"];

// 글 관리 화면 (전체 / 신고된 글 / 공지)
export default function AdminPostsContainer() {
    const [tab, setTab] = useState<Tab>("ALL");
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");
    const [selected, setSelected] = useState<{ postId: number; title: string; author: string; authorId: number | null } | null>(null);

    // 게시글 목록 (공지 탭이 아닐 때)
    const postsQuery = useQuery({
        queryKey: ["admin", "posts", tab, page, keyword],
        queryFn: () => getAdminPostsApi({ page, size: SIZE, reported: tab === "REPORTED", keyword }),
        enabled: tab !== "NOTICE",
    });

    // 공지 목록 (공지 탭) - 공지는 notices 테이블에서 관리
    const noticesQuery = useQuery({
        queryKey: ["admin", "notices", page, keyword],
        queryFn: () => getAdminNoticesApi({ page, size: SIZE, keyword }),
        enabled: tab === "NOTICE",
    });

    const activeQuery = tab === "NOTICE" ? noticesQuery : postsQuery;
    const totalPages = activeQuery.data?.data?.total_pages;

    const changeTab = (next: Tab) => {
        setTab(next);
        setPage(1);
    };
    const search = (value: string) => {
        setKeyword(value);
        setPage(1);
    };

    return (
        <>
            <AdminPageHeader
                title="글 관리"
                description="게시글을 확인하고 신고된 글을 처리합니다"
                action={<Link href="/admin/notices/write" className={primaryButtonClass}>+ 공지 작성</Link>}
            />

            <AdminCard>
                <div className="flex items-center justify-between px-6 py-5">
                    <AdminTabs tabs={TABS} value={tab} onChange={changeTab} />
                    <AdminSearch onSearch={search} />
                </div>

                <AdminTable headers={HEADERS}>
                    {activeQuery.isPending ? (
                        <TableMessage colSpan={HEADERS.length}>불러오는 중...</TableMessage>
                    ) : activeQuery.isError ? (
                        <TableMessage colSpan={HEADERS.length}>{errorText(activeQuery.error)}</TableMessage>
                    ) : tab === "NOTICE" ? (
                        noticesQuery.data?.data?.items?.length ? (
                            noticesQuery.data.data.items.map((notice) => (
                                <tr key={notice.notice_id}>
                                    <td className={tdClass}>{notice.notice_id}</td>
                                    <td className={tdClass}>[공지] {notice.notice_title}</td>
                                    <td className={tdClass}>관리자</td>
                                    <td className={tdClass}>{formatDate(notice.notice_created_at)}</td>
                                    <td className={tdClass}>-</td>
                                    <td className={tdClass}><StatusBadge tone="purple">공지</StatusBadge></td>
                                    <td className={tdClass}>
                                        <Link href={`/admin/notices/${notice.notice_id}/edit`} className="font-bold text-[#3B82F6]">보기</Link>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <TableMessage colSpan={HEADERS.length}>공지가 없습니다.</TableMessage>
                        )
                    ) : postsQuery.data?.data?.items?.length ? (
                        postsQuery.data.data.items.map((post) => {
                            const author = post.user?.user_nickname ?? "-";
                            return (
                                <tr key={post.post_id}>
                                    <td className={tdClass}>{post.post_id}</td>
                                    <td className={tdClass}>{post.post_title}</td>
                                    <td className={tdClass}>{author}</td>
                                    <td className={tdClass}>{formatDate(post.post_created_at)}</td>
                                    <td className={tdClass}>{post.report_count}</td>
                                    <td className={tdClass}>
                                        {post.pending_report_count > 0 ? (
                                            <StatusBadge tone="red">신고됨</StatusBadge>
                                        ) : (
                                            <StatusBadge tone="green">게시중</StatusBadge>
                                        )}
                                    </td>
                                    <td className={tdClass}>
                                        <button
                                            type="button"
                                            onClick={() => setSelected({ postId: post.post_id, title: post.post_title, author, authorId: post.user?.user_id ?? null })}
                                            className="font-bold text-[#3B82F6]"
                                        >
                                            보기
                                        </button>
                                    </td>
                                </tr>
                            );
                        })
                    ) : (
                        <TableMessage colSpan={HEADERS.length}>
                            {tab === "REPORTED" ? "처리할 신고가 없습니다." : "게시글이 없습니다."}
                        </TableMessage>
                    )}
                </AdminTable>

                <AdminPagination page={page} totalPages={totalPages} onChange={setPage} />
            </AdminCard>

            {selected && (
                <PostManageModal
                    postId={selected.postId}
                    title={selected.title}
                    author={selected.author}
                    authorId={selected.authorId}
                    onClose={() => setSelected(null)}
                />
            )}
        </>
    );
}
