"use client";

import { createAdminNoticeApi, updateAdminNoticeApi } from "@/api/admin/admin.api";
import { NoticeSaveRequest } from "@/types/admin/admin.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminCard, AdminPageHeader, errorText, primaryButtonClass, secondaryButtonClass } from "../../../_component/AdminUi";

const MAX_TITLE = 200;
const labelClass = "mb-2 block text-[14px] font-bold";
const inputClass =
    "w-full rounded-lg border border-[#D1D5DB] px-4 text-[14px] outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]";

// 공지 작성·수정 공용 폼 (noticeId가 있으면 수정)
export default function NoticeForm({ noticeId, initial }: { noticeId?: number; initial?: NoticeSaveRequest }) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [title, setTitle] = useState(initial?.notice_title ?? "");
    const [content, setContent] = useState(initial?.notice_content ?? "");
    const [pinned, setPinned] = useState(initial?.notice_is_pinned ?? false);
    const [message, setMessage] = useState("");
    const isEdit = noticeId !== undefined;

    const saveMutation = useMutation({
        mutationFn: async (body: NoticeSaveRequest) => {
            if (noticeId !== undefined) await updateAdminNoticeApi(noticeId, body);
            else await createAdminNoticeApi(body);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["admin"] });
            router.push("/admin/notices");
        },
        onError: (err) => setMessage(errorText(err)),
    });

    const handleSubmit = () => {
        if (!title.trim() || !content.trim()) {
            setMessage("제목과 내용을 입력하세요.");
            return;
        }
        setMessage("");
        saveMutation.mutate({ notice_title: title.trim(), notice_content: content.trim(), notice_is_pinned: pinned });
    };

    return (
        <>
            <AdminPageHeader title={isEdit ? "공지 수정" : "공지 작성"} backHref="/admin/notices" backLabel="공지 목록" />

            <AdminCard>
                <div className="flex flex-col gap-7 px-8 py-7">
                    <div>
                        <label className={labelClass} htmlFor="notice-title">
                            제목 <span className="text-[#E5484D]">*</span>
                        </label>
                        <input
                            id="notice-title"
                            value={title}
                            maxLength={MAX_TITLE}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="공지 제목을 입력하세요"
                            className={`${inputClass} h-11`}
                        />
                    </div>

                    <div>
                        <label className={labelClass} htmlFor="notice-content">
                            내용 <span className="text-[#E5484D]">*</span>
                        </label>
                        <textarea
                            id="notice-content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="공지 내용을 입력하세요"
                            className={`${inputClass} h-72 resize-y py-3 leading-6`}
                        />
                    </div>

                    <div>
                        <p className={labelClass}>게시 설정</p>
                        <label className="inline-flex cursor-pointer items-center gap-2.5 text-[14px]">
                            <input
                                type="checkbox"
                                checked={pinned}
                                onChange={(e) => setPinned(e.target.checked)}
                                className="size-4.5 accent-[#3B82F6]"
                            />
                            <span className="font-bold">상단 고정</span>
                            <span className="text-[13px] text-[#9CA3AF]">회원 공지 목록 맨 위에 고정됩니다</span>
                        </label>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#F3F4F6] px-8 py-5">
                    <p className="text-[13px] text-[#E5484D]">{message}</p>
                    <div className="flex gap-2">
                        <button type="button" onClick={() => router.push("/admin/notices")} className={secondaryButtonClass}>
                            취소
                        </button>
                        <button type="button" onClick={handleSubmit} disabled={saveMutation.isPending} className={primaryButtonClass}>
                            {isEdit ? "수정 완료" : "공지 등록"}
                        </button>
                    </div>
                </div>
            </AdminCard>
        </>
    );
}
