"use client";

import { getAdminSanctionsApi } from "@/api/admin/admin.api";
import { SanctionStatusFilter } from "@/types/admin/admin.type";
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
    tdClass,
} from "../../../_component/AdminUi";
import { sanctionBadge } from "./sanctionStatus";

const TABS: { value: SanctionStatusFilter; label: string }[] = [
    { value: "ALL", label: "전체" },
    { value: "WARNED", label: "경고 중" },
    { value: "SUSPENDED", label: "정지 중" },
    { value: "PERMANENT", label: "영구정지" },
];
const SIZE = 10;
const HEADERS = ["회원번호", "닉네임", "이메일", "신고받은 글", "경고", "상태", "대기 문의", "관리"];

// 제재 회원 화면 (신고받은 글이 있거나 경고받은 작성자) - 답변 대기 문의가 있는 회원이 위로
export default function AdminSanctionsContainer() {
    const [tab, setTab] = useState<SanctionStatusFilter>("ALL");
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "sanctions", tab, page, keyword],
        queryFn: () => getAdminSanctionsApi({ page, size: SIZE, status: tab, keyword }),
    });

    const items = data?.data?.items ?? [];

    return (
        <>
            <AdminPageHeader
                title="제재 회원"
                description="신고받은 글 작성자의 경고·정지를 관리하고, 이의 신청 문의를 보고 정지를 해제합니다"
            />

            <AdminCard>
                <div className="flex items-center justify-between px-6 py-5">
                    <AdminTabs
                        tabs={TABS}
                        value={tab}
                        onChange={(next) => {
                            setTab(next);
                            setPage(1);
                        }}
                    />
                    <AdminSearch
                        placeholder="닉네임·이메일 검색"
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
                        <TableMessage colSpan={HEADERS.length}>해당하는 회원이 없습니다.</TableMessage>
                    ) : (
                        items.map((user) => {
                            const badge = sanctionBadge(user.state);
                            return (
                                <tr key={user.user_id}>
                                    <td className={tdClass}>{user.user_id}</td>
                                    <td className={tdClass}>{user.user_nickname ?? "-"}</td>
                                    <td className={tdClass}>{user.user_email}</td>
                                    <td className={tdClass}>{user.reported_post_count}</td>
                                    <td className={tdClass}>{user.state.warning_count}회</td>
                                    <td className={tdClass}>
                                        <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                                    </td>
                                    <td className={tdClass}>
                                        {user.pending_inquiry_count > 0 ? (
                                            <StatusBadge tone="yellow">{user.pending_inquiry_count}건</StatusBadge>
                                        ) : (
                                            "-"
                                        )}
                                    </td>
                                    <td className={tdClass}>
                                        <Link href={`/admin/sanctions/${user.user_id}`} className="font-bold text-[#3B82F6]">
                                            보기
                                        </Link>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </AdminTable>

                <AdminPagination page={page} totalPages={data?.data?.total_pages} onChange={setPage} />
            </AdminCard>
        </>
    );
}
