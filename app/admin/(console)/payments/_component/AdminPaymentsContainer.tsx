"use client";

import { getAdminPaymentsApi } from "@/api/admin/admin.api";
import { PaymentStatus, PaymentStatusLabel } from "@/types/admin/admin.type";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
    AdminCard,
    AdminPageHeader,
    AdminPagination,
    AdminSearch,
    AdminTable,
    AdminTabs,
    BadgeTone,
    StatusBadge,
    TableMessage,
    errorText,
    formatDate,
    formatWon,
    tdClass,
} from "../../../_component/AdminUi";

type Tab = "ALL" | PaymentStatus;
const TABS: { value: Tab; label: string }[] = [
    { value: "ALL", label: "전체" },
    { value: "PAID", label: "결제 완료" },
    { value: "CANCELED", label: "결제 취소" },
    { value: "FAILED", label: "결제 실패" },
];
const statusTone: Record<PaymentStatus, BadgeTone> = {
    READY: "gray",
    PAID: "green",
    FAILED: "red",
    CANCELED: "yellow",
};
const SIZE = 10;
const HEADERS = ["결제번호", "회원", "상품", "금액", "결제일", "결제수단", "상태"];

// 결제 관리 화면 (조회만)
export default function AdminPaymentsContainer() {
    const [tab, setTab] = useState<Tab>("ALL");
    const [page, setPage] = useState(1);
    const [keyword, setKeyword] = useState("");

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "payments", tab, page, keyword],
        queryFn: () => getAdminPaymentsApi({ page, size: SIZE, status: tab === "ALL" ? undefined : tab, keyword }),
    });
    const items = data?.data?.items ?? [];

    return (
        <>
            <AdminPageHeader title="결제 관리" description="회원 결제 내역을 확인합니다" />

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
                        placeholder="주문번호·닉네임·이메일"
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
                        <TableMessage colSpan={HEADERS.length}>결제 내역이 없습니다.</TableMessage>
                    ) : (
                        items.map((payment) => (
                            <tr key={payment.payment_id}>
                                <td className={tdClass} title={payment.payment_order_id}>{payment.payment_order_id}</td>
                                <td className={tdClass} title={payment.user.user_email}>
                                    {payment.user.user_nickname ?? payment.user.user_email}
                                </td>
                                <td className={tdClass}>프리미엄 구독</td>
                                <td className={tdClass}>{formatWon(payment.payment_amount)}</td>
                                <td className={tdClass}>{formatDate(payment.payment_paid_at)}</td>
                                <td className={tdClass}>{payment.payment_method ?? "-"}</td>
                                <td className={tdClass}>
                                    <StatusBadge tone={statusTone[payment.payment_status]}>
                                        {PaymentStatusLabel[payment.payment_status]}
                                    </StatusBadge>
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
