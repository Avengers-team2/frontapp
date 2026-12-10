"use client";

import { cancelAdminWarningApi, getAdminSanctionApi, releaseAdminSanctionApi } from "@/api/admin/admin.api";
import { InquiryStatusLabel, InquiryTypeLabel } from "@/types/admin/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { use, useState } from "react";
import {
    AdminCard,
    AdminPageHeader,
    AdminTable,
    StatusBadge,
    TableMessage,
    errorText,
    formatDate,
    formatDateTime,
    primaryButtonClass,
    tdClass,
} from "../../../_component/AdminUi";
import { levelText, sanctionBadge, warningsUntilNext } from "./sanctionStatus";

const MAX_REASON = 500;
const INQUIRY_HEADERS = ["번호", "문의 유형", "제목", "작성일", "상태", "관리"];

// 제재 회원 상세: 제재 상태 + 정지 해제, 경고 내역 + 경고 취소, 문의 목록 (이의 신청 확인)
export default function AdminSanctionDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const userId = Number(id);
    const queryClient = useQueryClient();

    const [releaseReason, setReleaseReason] = useState("");
    const [releaseMessage, setReleaseMessage] = useState("");
    // 취소 사유를 입력 중인 경고 (없으면 null)
    const [cancelTargetId, setCancelTargetId] = useState<number | null>(null);
    const [cancelReason, setCancelReason] = useState("");
    const [warningMessage, setWarningMessage] = useState("");

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "sanction", userId],
        queryFn: () => getAdminSanctionApi(userId),
        enabled: Number.isFinite(userId),
    });
    const detail = data?.data;

    const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin"] });

    // 정지 해제 (경고 수는 그대로, 지금 정지만 끝냄)
    const releaseMutation = useMutation({
        mutationFn: () => releaseAdminSanctionApi(userId, releaseReason.trim()),
        onSuccess: () => {
            setReleaseReason("");
            setReleaseMessage("정지를 해제했습니다.");
            refresh();
        },
        onError: (err) => setReleaseMessage(errorText(err)),
    });

    // 경고 취소 (억울한 경고) - 경고 수가 줄어 정지 단계 아래로 내려가면 정지도 풀림
    const cancelMutation = useMutation({
        mutationFn: (warningId: number) => cancelAdminWarningApi(userId, warningId, cancelReason.trim()),
        onSuccess: (res) => {
            setCancelTargetId(null);
            setCancelReason("");
            const state = res.data;
            setWarningMessage(
                state && !state.is_suspended
                    ? `경고를 취소했습니다. 누적 경고 ${state.warning_count}회 (정지 없음)`
                    : `경고를 취소했습니다. 누적 경고 ${state?.warning_count ?? "-"}회`
            );
            refresh();
        },
        onError: (err) => setWarningMessage(errorText(err)),
    });

    const handleRelease = () => {
        if (!releaseReason.trim()) {
            setReleaseMessage("해제 사유를 입력하세요.");
            return;
        }
        if (confirm("이 회원의 정지를 해제할까요? 누적 경고 수는 그대로 남습니다.")) {
            releaseMutation.mutate();
        }
    };

    const handleCancel = (warningId: number) => {
        if (!cancelReason.trim()) {
            setWarningMessage("취소 사유를 입력하세요.");
            return;
        }
        cancelMutation.mutate(warningId);
    };

    if (isPending) return <p className="text-sm text-[#6B7280]">불러오는 중...</p>;
    if (isError || !detail) return <p className="text-sm text-[#E5484D]">{errorText(error)}</p>;

    const { state } = detail;
    const badge = sanctionBadge(state);

    return (
        <>
            <AdminPageHeader
                title="제재 회원 상세"
                backHref="/admin/sanctions"
                backLabel="제재 회원 목록"
                action={<StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>}
            />

            {/* 회원 정보 + 제재 상태 + 정지 해제 */}
            <AdminCard className="px-8 py-7">
                <h2 className="text-[20px] font-bold">{detail.user_nickname ?? "-"}</h2>
                <dl className="mt-5 flex flex-wrap gap-x-16 gap-y-2 border-b border-[#F3F4F6] pb-5 text-[13px]">
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">회원번호</dt><dd>#{detail.user_id}</dd></div>
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">이메일</dt><dd>{detail.user_email}</dd></div>
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">계정 상태</dt><dd>{detail.user_status}</dd></div>
                </dl>
                <dl className="mt-5 flex flex-wrap gap-x-16 gap-y-2 text-[13px]">
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">누적 경고</dt><dd className="font-bold">{state.warning_count}회</dd></div>
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">도달 단계</dt><dd>{levelText(state.sanction_level)}</dd></div>
                    <div className="flex gap-3">
                        <dt className="text-[#9CA3AF]">정지</dt>
                        <dd>
                            {state.is_permanent
                                ? "영구정지"
                                : state.is_suspended
                                  ? `${formatDateTime(state.suspended_until)}까지`
                                  : "없음"}
                        </dd>
                    </div>
                    <div className="flex gap-3">
                        <dt className="text-[#9CA3AF]">다음 정지까지</dt>
                        <dd>경고 {warningsUntilNext(state.warning_count)}회</dd>
                    </div>
                </dl>
                {state.released_at && (
                    <p className="mt-3 text-[13px] text-[#6B7280]">
                        마지막 해제 {formatDateTime(state.released_at)} · {state.release_reason}
                    </p>
                )}

                {state.is_suspended && (
                    <div className="mt-6 border-t border-[#F3F4F6] pt-6">
                        <h3 className="mb-3 text-[15px] font-bold">정지 해제</h3>
                        <div className="flex gap-2">
                            <input
                                value={releaseReason}
                                maxLength={MAX_REASON}
                                onChange={(e) => setReleaseReason(e.target.value)}
                                placeholder="해제 사유를 입력하세요 (예: 이의 신청 문의 확인 후 해제)"
                                className="h-11 min-w-0 flex-1 rounded-lg border border-[#D1D5DB] px-4 text-[14px] outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]"
                            />
                            <button type="button" onClick={handleRelease} disabled={releaseMutation.isPending} className={primaryButtonClass}>
                                정지 해제
                            </button>
                        </div>
                        <p className="mt-2 text-[12px] text-[#9CA3AF]">
                            지금 걸린 정지만 끝나고 누적 경고는 그대로 남습니다. 억울한 경고라면 아래 경고 내역에서 경고를 취소하세요.
                        </p>
                    </div>
                )}
                {releaseMessage && <p className="mt-3 text-[13px] text-[#6B7280]">{releaseMessage}</p>}
            </AdminCard>

            {/* 경고 내역 + 경고 취소 */}
            <AdminCard className="mt-5 px-8 py-7">
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-[18px] font-bold">경고 내역 {detail.warnings.length > 0 && `(${detail.warnings.length})`}</h3>
                    <p className="text-[13px] text-[#6B7280]">{warningMessage}</p>
                </div>

                {detail.warnings.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#9CA3AF]">경고 내역이 없습니다.</p>
                ) : (
                    <ul className="flex flex-col gap-3">
                        {detail.warnings.map((warning) => (
                            <li key={warning.warning_id} className="rounded-xl border border-[#E5E7EB] px-5 py-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <StatusBadge tone={warning.is_cancelled ? "gray" : "yellow"}>
                                            {warning.is_cancelled ? "취소됨" : "유효"}
                                        </StatusBadge>
                                        {warning.post_id != null ? (
                                            <Link
                                                href={`/posts/${warning.post_id}`}
                                                target="_blank"
                                                className="truncate text-[14px] font-bold hover:text-[#3B82F6]"
                                            >
                                                #{warning.post_id} {warning.post_title ?? ""} ↗
                                            </Link>
                                        ) : (
                                            <span className="text-[14px] font-bold">-</span>
                                        )}
                                    </div>
                                    <span className="shrink-0 text-[12px] text-[#9CA3AF]">
                                        {warning.admin_name ?? "관리자"} · {formatDateTime(warning.warning_created_at)}
                                    </span>
                                </div>

                                <p className="mt-2 whitespace-pre-wrap text-[14px] text-[#374151]">{warning.warning_reason}</p>

                                {warning.is_cancelled ? (
                                    <p className="mt-2 text-right text-[12px] text-[#9CA3AF]">
                                        취소: {warning.cancel_reason} · {warning.cancelled_admin_name ?? "관리자"} · {formatDateTime(warning.cancelled_at)}
                                    </p>
                                ) : cancelTargetId === warning.warning_id ? (
                                    <div className="mt-3 flex gap-2">
                                        <input
                                            value={cancelReason}
                                            maxLength={MAX_REASON}
                                            onChange={(e) => setCancelReason(e.target.value)}
                                            placeholder="취소 사유를 입력하세요"
                                            className="h-9 min-w-0 flex-1 rounded-lg border border-[#D1D5DB] px-3 text-[13px] outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCancelTargetId(null);
                                                setCancelReason("");
                                            }}
                                            className="rounded-lg border border-[#D1D5DB] px-4 py-1.5 text-[13px] text-[#374151]"
                                        >
                                            닫기
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleCancel(warning.warning_id)}
                                            disabled={cancelMutation.isPending}
                                            className="rounded-lg bg-[#3B82F6] px-4 py-1.5 text-[13px] font-bold text-white disabled:opacity-60"
                                        >
                                            경고 취소
                                        </button>
                                    </div>
                                ) : (
                                    <div className="mt-3 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCancelTargetId(warning.warning_id);
                                                setCancelReason("");
                                                setWarningMessage("");
                                            }}
                                            className="rounded-lg border border-[#D1D5DB] px-4 py-1.5 text-[13px] text-[#374151]"
                                        >
                                            경고 취소
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </AdminCard>

            {/* 문의 목록 (이의 신청 확인) */}
            <AdminCard className="mt-5">
                <div className="px-8 pt-7 pb-4">
                    <h3 className="text-[18px] font-bold">문의 내역</h3>
                    <p className="mt-1 text-[13px] text-[#6B7280]">정지 이의 신청은 &apos;기타&apos; 문의로 들어옵니다</p>
                </div>
                <AdminTable headers={INQUIRY_HEADERS}>
                    {detail.inquiries.length === 0 ? (
                        <TableMessage colSpan={INQUIRY_HEADERS.length}>문의가 없습니다.</TableMessage>
                    ) : (
                        detail.inquiries.map((inquiry) => (
                            <tr key={inquiry.inquiry_id}>
                                <td className={tdClass}>{inquiry.inquiry_id}</td>
                                <td className={tdClass}>{InquiryTypeLabel[inquiry.inquiry_type] ?? inquiry.inquiry_type}</td>
                                <td className={tdClass}>{inquiry.inquiry_title}</td>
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
                <div className="h-4" />
            </AdminCard>
        </>
    );
}
