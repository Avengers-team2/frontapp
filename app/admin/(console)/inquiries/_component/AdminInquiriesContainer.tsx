"use client";

import { getAdminInquiriesApi } from "@/api/admin/admin.api";
import { InquiryStatus, InquiryStatusLabel, InquiryTypeLabel } from "@/types/admin/admin.type";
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
    tdClass,
} from "../../../_component/AdminUi";

type Tab = "ALL" | InquiryStatus;
const TABS: { value: Tab; label: string }[] = [
    { value: "ALL", label: "전체" },
    { value: "WAITING", label: "답변 대기" },
    { value: "ANSWERED", label: "답변 완료" },
];
const SIZE = 10;
const HEADERS = ["번호", "문의 유형", "제목", "작성자", "작성일", "상태", "관리"];

// 문의 관리 화면 (전체 / 답변 대기 / 답변 완료)
export default function AdminInquiriesContainer() {
    const [tab, setTab] = useState<Tab>("ALL");
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "inquiries", tab, page, keyword],
        queryFn: () =>
            getAdminInquiriesApi({ page, size: SIZE, status: tab === "ALL" ? undefined : tab, keyword }),
    });

    const items = data?.data?.items ?? [];

    return (
        <>
            <AdminPageHeader title="문의 관리" description="회원 문의를 확인하고 답변합니다" />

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
                        <TableMessage colSpan={HEADERS.length}>문의가 없습니다.</TableMessage>
                    ) : (
                        items.map((inquiry) => (
                            <tr key={inquiry.inquiry_id}>
                                <td className={tdClass}>{inquiry.inquiry_id}</td>
                                <td className={tdClass}>{InquiryTypeLabel[inquiry.inquiry_type] ?? inquiry.inquiry_type}</td>
                                <td className={tdClass}>{inquiry.inquiry_title}</td>
                                <td className={tdClass}>{inquiry.user?.user_nickname ?? "-"}</td>
                                <td className={tdClass}>{formatDate(inquiry.inquiry_created_at)}</td>
                                <td className={tdClass}>
                                    <StatusBadge tone={inquiry.inquiry_status === "WAITING" ? "yellow" : inquiry.inquiry_status === "CANCELED" ? "gray" : "green"}>
                                        {InquiryStatusLabel[inquiry.inquiry_status]}
                                    </StatusBadge>
                                </td>
                                <td className={tdClass}>
                                    <Link href={`/admin/inquiries/${inquiry.inquiry_id}`} className="font-bold text-[#3B82F6]">
                                        {inquiry.inquiry_status === "WAITING" ? "답변" : "보기"}
                                    </Link>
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
