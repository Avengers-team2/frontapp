"use client";

import { getAdminLogsApi } from "@/api/admin/admin.api";
import {
    AdminLog,
    AdminLogAction,
    AdminLogActionLabel,
    AdminLogTargetLabel,
    PostReportStatus,
    PostReportStatusLabel,
} from "@/types/admin/admin.type";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
    AdminCard,
    AdminPageHeader,
    AdminPagination,
    AdminTable,
    AdminTabs,
    BadgeTone,
    StatusBadge,
    TableMessage,
    errorText,
    formatDateTime,
    tdClass,
} from "../../../_component/AdminUi";

type Tab = "ALL" | AdminLogAction;
const TABS: { value: Tab; label: string }[] = [
    { value: "ALL", label: "전체" },
    ...(Object.keys(AdminLogActionLabel) as AdminLogAction[]).map((action) => ({
        value: action,
        label: AdminLogActionLabel[action],
    })),
];
const actionTone: Record<AdminLogAction, BadgeTone> = {
    WARN: "red",
    WARNING_CANCEL: "gray",
    SANCTION_RELEASE: "green",
    REPORT_PROCESS: "yellow",
    POST_DELETE: "red",
    INQUIRY_ANSWER: "blue",
    NOTICE_CREATE: "purple",
};
const SIZE = 10;
const HEADERS = ["일시", "관리자", "작업", "대상", "내용"];

// 대상 칸: 상세 화면이 있는 대상은 링크로
function TargetCell({ log }: { log: AdminLog }) {
    const label = `${AdminLogTargetLabel[log.target_type]} #${log.target_id}`;
    const href =
        log.target_type === "USER"
            ? `/admin/sanctions/${log.target_id}`
            : log.target_type === "INQUIRY"
              ? `/admin/inquiries/${log.target_id}`
              : log.target_type === "NOTICE"
                ? `/admin/notices/${log.target_id}/edit`
                : null;

    if (!href) return <>{label}</>;
    return (
        <Link href={href} className="font-bold text-[#3B82F6]">
            {label}
        </Link>
    );
}

// 내용 칸: 신고 처리는 처리 결과를 한글로
function detailText(log: AdminLog) {
    if (log.action === "REPORT_PROCESS" && log.detail) {
        return PostReportStatusLabel[log.detail as PostReportStatus] ?? log.detail;
    }
    return log.detail ?? "-";
}

// 작업 기록 화면 (조회만)
export default function AdminLogsContainer() {
    const [tab, setTab] = useState<Tab>("ALL");
    const [page, setPage] = useState(1);

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "logs", tab, page],
        queryFn: () => getAdminLogsApi({ page, size: SIZE, action: tab === "ALL" ? undefined : tab }),
    });
    const items = data?.data?.items ?? [];

    return (
        <>
            <AdminPageHeader title="작업 기록" description="관리자가 처리한 경고·신고·문의·공지 기록을 확인합니다" />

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
                </div>

                <AdminTable headers={HEADERS}>
                    {isPending ? (
                        <TableMessage colSpan={HEADERS.length}>불러오는 중...</TableMessage>
                    ) : isError ? (
                        <TableMessage colSpan={HEADERS.length}>{errorText(error)}</TableMessage>
                    ) : items.length === 0 ? (
                        <TableMessage colSpan={HEADERS.length}>작업 기록이 없습니다.</TableMessage>
                    ) : (
                        items.map((log, index) => (
                            <tr key={`${log.action}-${log.target_id}-${log.acted_at}-${index}`}>
                                <td className={tdClass}>{formatDateTime(log.acted_at)}</td>
                                <td className={tdClass}>{log.admin_name}</td>
                                <td className={tdClass}>
                                    <StatusBadge tone={actionTone[log.action]}>{AdminLogActionLabel[log.action]}</StatusBadge>
                                </td>
                                <td className={tdClass}>
                                    <TargetCell log={log} />
                                </td>
                                <td className={tdClass} title={log.detail ?? undefined}>
                                    {detailText(log)}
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
