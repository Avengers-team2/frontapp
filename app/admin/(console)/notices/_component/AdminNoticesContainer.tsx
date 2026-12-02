"use client";

import { deleteAdminNoticeApi, getAdminNoticesApi } from "@/api/admin/admin.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
    AdminCard,
    AdminPageHeader,
    AdminPagination,
    AdminSearch,
    AdminTable,
    StatusBadge,
    TableMessage,
    errorText,
    formatDate,
    primaryButtonClass,
    tdClass,
} from "../../../_component/AdminUi";

const SIZE = 10;
const HEADERS = ["번호", "제목", "작성자", "작성일", "조회수", "상태", "관리"];

// 공지 관리 화면 (상단 고정 공지가 먼저 나옴)
export default function AdminNoticesContainer() {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "notices", page, keyword],
        queryFn: () => getAdminNoticesApi({ page, size: SIZE, keyword }),
    });
    const items = data?.data?.items ?? [];

    const deleteMutation = useMutation({
        mutationFn: deleteAdminNoticeApi,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "notices"] }),
        onError: (err) => alert(errorText(err)),
    });

    const handleDelete = (noticeId: number, title: string) => {
        if (confirm(`"${title}" 공지를 삭제할까요?`)) deleteMutation.mutate(noticeId);
    };

    return (
        <>
            <AdminPageHeader
                title="공지 관리"
                description="회원 사이트에 노출되는 공지사항을 관리합니다"
                action={<Link href="/admin/notices/write" className={primaryButtonClass}>+ 공지 작성</Link>}
            />

            <AdminCard>
                <div className="flex items-center justify-end px-6 py-5">
                    <AdminSearch
                        onSearch={(value) => {
                            setKeyword(value);
                            setPage(1);
                        }}
                    />
                </div>

                <AdminTable headers={HEADERS}>
                    {isPending ? (
                        <TableMessage colSpan={HEADERS.length}>불러오는 중...</TableMessage>
                    ) : isError ? (
                        <TableMessage colSpan={HEADERS.length}>{errorText(error)}</TableMessage>
                    ) : items.length === 0 ? (
                        <TableMessage colSpan={HEADERS.length}>공지가 없습니다.</TableMessage>
                    ) : (
                        items.map((notice) => (
                            <tr key={notice.notice_id}>
                                <td className={tdClass}>{notice.notice_id}</td>
                                <td className={tdClass}>{notice.notice_title}</td>
                                <td className={tdClass}>관리자</td>
                                <td className={tdClass}>{formatDate(notice.notice_created_at)}</td>
                                <td className={tdClass}>{notice.notice_view_count.toLocaleString("ko-KR")}</td>
                                <td className={tdClass}>
                                    {notice.notice_is_pinned ? (
                                        <StatusBadge tone="purple">상단 고정</StatusBadge>
                                    ) : (
                                        <StatusBadge tone="green">게시중</StatusBadge>
                                    )}
                                </td>
                                <td className={tdClass}>
                                    <Link href={`/admin/notices/${notice.notice_id}/edit`} className="font-bold text-[#3B82F6]">수정</Link>
                                    <span className="mx-1 text-[#9CA3AF]">·</span>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(notice.notice_id, notice.notice_title)}
                                        disabled={deleteMutation.isPending}
                                        className="font-bold text-[#3B82F6]"
                                    >
                                        삭제
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </AdminTable>

                <AdminPagination page={page} totalPages={data?.data?.total_pages} onChange={setPage} />
            </AdminCard>
        </>
    );
}
