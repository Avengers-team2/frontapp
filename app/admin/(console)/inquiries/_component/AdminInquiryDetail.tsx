"use client";

import { answerAdminInquiryApi, getAdminInquiryApi } from "@/api/admin/admin.api";
import { InquiryStatusLabel, InquiryTypeLabel } from "@/types/admin/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import {
    AdminCard,
    AdminPageHeader,
    StatusBadge,
    errorText,
    formatDateTime,
    primaryButtonClass,
    secondaryButtonClass,
} from "../../../_component/AdminUi";

const MAX_ANSWER = 1000;

// 문의 상세 + 답변 작성 (이미 답변했으면 수정)
export default function AdminInquiryDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const inquiryId = Number(id);
    const router = useRouter();
    const queryClient = useQueryClient();
    // 입력 중인 답변 (아직 손대지 않았으면 null -> 기존 답변을 보여줌)
    const [draft, setDraft] = useState<string | null>(null);
    const [message, setMessage] = useState("");

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "inquiry", inquiryId],
        queryFn: () => getAdminInquiryApi(inquiryId),
        enabled: Number.isFinite(inquiryId),
    });
    const inquiry = data?.data;

    // 이미 답변이 있으면 입력칸에 채워서 수정할 수 있게
    const answer = draft ?? inquiry?.inquiry_answer ?? "";

    const answerMutation = useMutation({
        mutationFn: () => answerAdminInquiryApi(inquiryId, answer.trim()),
        onSuccess: () => {
            setMessage("답변을 등록했습니다.");
            queryClient.invalidateQueries({ queryKey: ["admin"] });
        },
        onError: (err) => setMessage(errorText(err)),
    });

    const handleSubmit = () => {
        if (!answer.trim()) {
            setMessage("답변 내용을 입력하세요.");
            return;
        }
        answerMutation.mutate();
    };

    if (isPending) return <p className="text-sm text-[#6B7280]">불러오는 중...</p>;
    if (isError || !inquiry) return <p className="text-sm text-[#E5484D]">{errorText(error)}</p>;

    const answered = inquiry.inquiry_status === "ANSWERED";
    const canceled = inquiry.inquiry_status === "CANCELED"; // 회원이 취소한 문의는 답변 못 함

    return (
        <>
            <AdminPageHeader
                title="문의 상세"
                backHref="/admin/inquiries"
                backLabel="문의 목록"
                action={
                    <StatusBadge tone={answered ? "green" : canceled ? "gray" : "yellow"}>{InquiryStatusLabel[inquiry.inquiry_status]}</StatusBadge>
                }
            />

            <AdminCard className="px-8 py-7">
                <div className="flex items-center gap-3">
                    <StatusBadge tone="blue">{InquiryTypeLabel[inquiry.inquiry_type] ?? inquiry.inquiry_type}</StatusBadge>
                    <h2 className="text-[20px] font-bold">{inquiry.inquiry_title}</h2>
                </div>
                <dl className="mt-5 flex flex-wrap gap-x-16 gap-y-2 border-b border-[#F3F4F6] pb-5 text-[13px]">
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">작성자</dt><dd>{inquiry.user?.user_nickname ?? "-"}</dd></div>
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">작성일</dt><dd>{formatDateTime(inquiry.inquiry_created_at)}</dd></div>
                    <div className="flex gap-3"><dt className="text-[#9CA3AF]">문의번호</dt><dd>#{inquiry.inquiry_id}</dd></div>
                </dl>
                <p className="mt-5 whitespace-pre-wrap text-[15px] leading-7">{inquiry.inquiry_content}</p>
            </AdminCard>

            {canceled ? (
                <AdminCard className="mt-5 px-8 py-7">
                    <h3 className="text-[18px] font-bold">답변 작성</h3>
                    <p className="mt-3 text-[14px] text-[#6B7280]">회원이 취소한 문의라 답변할 수 없습니다.</p>
                </AdminCard>
            ) : (
            <AdminCard className="mt-5 px-8 py-7">
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-[18px] font-bold">{answered ? "답변 수정" : "답변 작성"}</h3>
                    {answered && (
                        <span className="text-[13px] text-[#9CA3AF]">
                            {inquiry.answered_admin?.admin_name ?? "관리자"} · {formatDateTime(inquiry.inquiry_answered_at)}
                        </span>
                    )}
                </div>
                <div className="relative">
                    <textarea
                        value={answer}
                        maxLength={MAX_ANSWER}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="회원에게 보낼 답변을 입력하세요"
                        className="h-48 w-full resize-none rounded-lg border border-[#D1D5DB] px-4 py-3 text-[14px] outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]"
                    />
                    <span className="absolute right-4 bottom-3 text-[12px] text-[#9CA3AF]">
                        {answer.length} / {MAX_ANSWER}
                    </span>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                    <p className="text-[13px] text-[#6B7280]">{message}</p>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => router.push("/admin/inquiries")} className={secondaryButtonClass}>
                            취소
                        </button>
                        <button type="button" onClick={handleSubmit} disabled={answerMutation.isPending} className={primaryButtonClass}>
                            {answered ? "답변 수정" : "답변 등록"}
                        </button>
                    </div>
                </div>
            </AdminCard>
            )}
        </>
    );
}
