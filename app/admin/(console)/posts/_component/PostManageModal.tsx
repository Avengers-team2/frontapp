"use client";

import { deleteAdminPostApi, getAdminReportsApi, processAdminReportApi, warnAdminPostAuthorApi } from "@/api/admin/admin.api";
import { PostReportReasonLabel, PostReportStatus, PostReportStatusLabel } from "@/types/admin/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
    BadgeTone,
    StatusBadge,
    dangerButtonClass,
    errorText,
    formatDateTime,
    secondaryButtonClass,
} from "../../../_component/AdminUi";
import { sanctionBadge } from "../../sanctions/_component/sanctionStatus";

const MAX_WARNING_REASON = 500;

const statusTone: Record<PostReportStatus, BadgeTone> = {
    PENDING: "red",
    RESOLVED: "green",
    REJECTED: "gray",
};

// 글 하나 관리 팝업: 신고 내역 보기, 신고 처리(처리 완료/반려), 작성자 경고, 글 삭제
export default function PostManageModal({
    postId,
    title,
    author,
    authorId,
    onClose,
}: {
    postId: number;
    title: string;
    author: string;
    authorId: number | null;
    onClose: () => void;
}) {
    const queryClient = useQueryClient();
    const [message, setMessage] = useState("");
    const [warningReason, setWarningReason] = useState("");

    // 이 글의 신고 전체 (최대 50건)
    const reportsQuery = useQuery({
        queryKey: ["admin", "reports", postId],
        queryFn: () => getAdminReportsApi({ page: 1, size: 50, post_id: postId }),
    });

    const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin"] });

    const processMutation = useMutation({
        mutationFn: ({ reportId, status }: { reportId: number; status: "RESOLVED" | "REJECTED" }) =>
            processAdminReportApi(reportId, status),
        onSuccess: () => {
            setMessage("신고를 처리했습니다.");
            refresh();
        },
        onError: (error) => setMessage(errorText(error)),
    });

    const deleteMutation = useMutation({
        mutationFn: () => deleteAdminPostApi(postId),
        onSuccess: (res) => {
            refresh();
            alert(`글을 삭제했습니다. 대기 중이던 신고 ${res.data ?? 0}건도 처리 완료로 바뀌었어요.`);
            onClose();
        },
        onError: (error) => setMessage(errorText(error)),
    });

    // 작성자 경고 (같은 글로는 1번만, 3회마다 정지)
    const warnMutation = useMutation({
        mutationFn: () => warnAdminPostAuthorApi(postId, warningReason.trim()),
        onSuccess: (res) => {
            setWarningReason("");
            refresh();
            const state = res.data?.state;
            if (res.data?.newly_suspended && state) {
                setMessage(`경고를 줬습니다. 누적 ${state.warning_count}회로 ${sanctionBadge(state).label} 처리됐어요.`);
            } else {
                setMessage(`경고를 줬습니다. 누적 경고 ${state?.warning_count ?? "-"}회`);
            }
        },
        onError: (error) => setMessage(errorText(error)),
    });

    const handleWarn = () => {
        if (!warningReason.trim()) {
            setMessage("경고 사유를 입력하세요.");
            return;
        }
        if (confirm(`${author}님에게 경고를 줄까요? 경고 3회마다 글·댓글 작성이 정지됩니다.`)) {
            warnMutation.mutate();
        }
    };

    const handleDelete = () => {
        if (confirm("이 글을 삭제할까요? 회원 게시판에서 더 이상 보이지 않습니다.")) {
            deleteMutation.mutate();
        }
    };

    const reports = reportsQuery.data?.data?.items ?? [];

    return (
        <div className="fixed inset-0 z-10000 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
            <div
                className="flex max-h-[85vh] w-full max-w-[720px] flex-col rounded-2xl bg-white"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] px-8 py-6">
                    <div className="min-w-0">
                        <p className="text-[13px] text-[#6B7280]">#{postId} · {author}</p>
                        <h2 className="mt-1 truncate text-[20px] font-bold">{title}</h2>
                        <Link href={`/posts/${postId}`} target="_blank" className="mt-2 inline-block text-[13px] font-bold text-[#3B82F6]">
                            게시글 열기 ↗
                        </Link>
                    </div>
                    <button type="button" onClick={onClose} className="text-[22px] leading-none text-[#9CA3AF]" aria-label="닫기">×</button>
                </div>

                <div className="flex-1 overflow-y-auto px-8 py-6">
                    <h3 className="mb-3 text-[15px] font-bold">신고 내역 {reports.length > 0 && `(${reports.length})`}</h3>

                    {reportsQuery.isPending ? (
                        <p className="py-8 text-center text-sm text-[#9CA3AF]">불러오는 중...</p>
                    ) : reportsQuery.isError ? (
                        <p className="py-8 text-center text-sm text-[#E5484D]">{errorText(reportsQuery.error)}</p>
                    ) : reports.length === 0 ? (
                        <p className="py-8 text-center text-sm text-[#9CA3AF]">신고 내역이 없습니다.</p>
                    ) : (
                        <ul className="flex flex-col gap-3">
                            {reports.map((report) => (
                                <li key={report.post_report_id} className="rounded-xl border border-[#E5E7EB] px-5 py-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <StatusBadge tone={statusTone[report.post_report_status]}>
                                                {PostReportStatusLabel[report.post_report_status]}
                                            </StatusBadge>
                                            <span className="text-[14px] font-bold">{PostReportReasonLabel[report.post_report_reason]}</span>
                                        </div>
                                        <span className="text-[12px] text-[#9CA3AF]">
                                            {report.user?.user_nickname ?? "-"} · {formatDateTime(report.post_report_created_at)}
                                        </span>
                                    </div>

                                    {report.post_report_detail && (
                                        <p className="mt-2 whitespace-pre-wrap text-[14px] text-[#374151]">{report.post_report_detail}</p>
                                    )}

                                    {report.post_report_status === "PENDING" ? (
                                        <div className="mt-3 flex justify-end gap-2">
                                            <button
                                                type="button"
                                                disabled={processMutation.isPending}
                                                onClick={() => processMutation.mutate({ reportId: report.post_report_id, status: "REJECTED" })}
                                                className="rounded-lg border border-[#D1D5DB] px-4 py-1.5 text-[13px] text-[#374151] disabled:opacity-60"
                                            >
                                                반려
                                            </button>
                                            <button
                                                type="button"
                                                disabled={processMutation.isPending}
                                                onClick={() => processMutation.mutate({ reportId: report.post_report_id, status: "RESOLVED" })}
                                                className="rounded-lg bg-[#3B82F6] px-4 py-1.5 text-[13px] font-bold text-white disabled:opacity-60"
                                            >
                                                처리 완료
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="mt-2 text-right text-[12px] text-[#9CA3AF]">
                                            {report.processed_admin?.admin_name ?? "관리자"} · {formatDateTime(report.post_report_processed_at)}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className="mt-8 mb-3 flex items-center justify-between">
                        <h3 className="text-[15px] font-bold">작성자 경고</h3>
                        {authorId != null && (
                            <Link href={`/admin/sanctions/${authorId}`} className="text-[13px] font-bold text-[#3B82F6]">
                                제재 내역 보기 →
                            </Link>
                        )}
                    </div>
                    <div className="rounded-xl border border-[#E5E7EB] px-5 py-4">
                        <p className="text-[13px] text-[#6B7280]">
                            경고 3회 7일 · 6회 30일 · 9회 1년 · 12회 영구 정지 (글·댓글 작성 금지)
                        </p>
                        <div className="mt-3 flex gap-2">
                            <input
                                value={warningReason}
                                maxLength={MAX_WARNING_REASON}
                                onChange={(e) => setWarningReason(e.target.value)}
                                placeholder="경고 사유를 입력하세요 (회원 제재 내역에 남습니다)"
                                className="h-9 min-w-0 flex-1 rounded-lg border border-[#D1D5DB] px-3 text-[13px] outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]"
                            />
                            <button
                                type="button"
                                onClick={handleWarn}
                                disabled={warnMutation.isPending}
                                className="rounded-lg bg-[#F59E0B] px-4 py-1.5 text-[13px] font-bold whitespace-nowrap text-white disabled:opacity-60"
                            >
                                경고 주기
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#E5E7EB] px-8 py-5">
                    <p className="text-[13px] text-[#6B7280]">{message}</p>
                    <div className="flex gap-2">
                        <button type="button" onClick={onClose} className={secondaryButtonClass}>닫기</button>
                        <button type="button" onClick={handleDelete} disabled={deleteMutation.isPending} className={dangerButtonClass}>
                            글 삭제
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
