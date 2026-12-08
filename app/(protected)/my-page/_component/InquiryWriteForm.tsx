"use client"

import { createInquiryApi } from "@/api/inquiry/inquiry.api";
import { InquiryType } from "@/types/inquiry/inquiry.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { labelClass, secondaryButtonClass, sectionTitleClass } from "../edit/_component/fieldStyle";
import InquiryTypeSelect from "./InquiryTypeSelect";
import { INQUIRY_CREATED_FLAG, MY_INQUIRIES_KEY } from "./MyInquiryContainer";

const MAX_TITLE = 100;
const MAX_CONTENT = 2000;

const fieldClass =
    "w-full rounded-xl border-[1.2px] border-line-strong bg-white px-4.75 text-lg text-ink-900 placeholder:text-ink-200 focus:border-sub focus:outline-none";

// 문의 작성 화면 (/my-page/inquiry/write) — 등록하거나 취소하면 문의 목록으로 돌아감
export default function InquiryWriteForm() {
    const queryClient = useQueryClient();
    const router = useRouter();
    const [type, setType] = useState<InquiryType>("PAYMENT");
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const createMutation = useMutation({
        mutationFn: () => createInquiryApi({ inquiry_type: type, inquiry_title: title.trim(), inquiry_content: content.trim() }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [MY_INQUIRIES_KEY] });
            // 목록 화면에서 "문의를 등록했어요" 알림을 띄우도록 표시만 남기고 이동
            try {
                sessionStorage.setItem(INQUIRY_CREATED_FLAG, "1");
            } catch {}
            router.push("/my-page/inquiry");
        },
        onError: (error) => setErrorMessage(error.message),
    });

    const handleSubmit = () => {
        if (!title.trim() || !content.trim()) {
            setErrorMessage("제목과 내용을 입력해 주세요.");
            return;
        }
        setErrorMessage("");
        createMutation.mutate();
    }

    return (
        <section className="pt-12">
            <h2 className={sectionTitleClass}>문의 작성</h2>

            <div className="mt-8 flex flex-col gap-7">
                <div>
                    <p className={labelClass}>문의 유형</p>
                    <div className="mt-3">
                        <InquiryTypeSelect value={type} onChange={setType} />
                    </div>
                </div>

                <label className="block">
                    <p className={labelClass}>제목</p>
                    <input
                        value={title}
                        maxLength={MAX_TITLE}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="제목을 입력해 주세요."
                        className={`${fieldClass} mt-3 h-14.5`}
                    />
                </label>

                <label className="block">
                    <p className={labelClass}>내용</p>
                    <textarea
                        value={content}
                        maxLength={MAX_CONTENT}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="문의 내용을 자세히 적어 주세요."
                        className={`${fieldClass} mt-3 h-60 resize-none py-4 leading-[1.6]`}
                    />
                    <div className="mt-2.5 flex justify-end text-base text-ink-400">
                        <span>{content.length.toLocaleString()} / {MAX_CONTENT.toLocaleString()}자</span>
                    </div>
                </label>
            </div>

            {errorMessage && <p className="mt-4 text-lg font-semibold text-danger">{errorMessage}</p>}

            <div className="mt-8 flex justify-end gap-2.5">
                <button type="button" onClick={() => router.push("/my-page/inquiry")} className={secondaryButtonClass}>취소</button>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={createMutation.isPending}
                    className="flex h-13 items-center rounded-full border border-main-dark bg-white px-7.5 text-xl font-semibold text-main-dark transition-colors enabled:hover:bg-main-dark enabled:hover:text-white disabled:opacity-50"
                >
                    확인
                </button>
            </div>
        </section>
    );
}
