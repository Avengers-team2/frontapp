"use client"

import { reportPostApi } from "@/api/post/postReport.api";
import { POST_REPORT_REASONS, PostReportReason } from "@/types/post/postReport.type";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

const MAX_DETAIL = 500;

interface PostReportModalProps {
    postId: number;
    postTitle: string;
    onClose: () => void;
}

// 게시글 신고 팝업 (사유 1개 선택 필수 + 추가 설명 선택, 기타는 설명 필수)
export default function PostReportModal({postId, postTitle, onClose}: PostReportModalProps) {
    const [reason, setReason] = useState<PostReportReason>("SPAM");
    const [detail, setDetail] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const reportMutation = useMutation({
        mutationFn: () =>
            reportPostApi(postId, {
                post_report_reason: reason,
                post_report_detail: detail.trim() || null,
            }),
        onSuccess: () => {
            window.alert("신고가 접수됐어요. 관리자가 확인한 뒤 처리할게요.");
            onClose();
        },
        onError: (error) => setErrorMessage(error.message),
    });

    const handleSubmit = () => {
        if (reason === "ETC" && !detail.trim()) {
            setErrorMessage("기타를 선택한 경우 신고 사유를 적어 주세요.");
            return;
        }
        setErrorMessage("");
        reportMutation.mutate();
    }

    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50" onClick={onClose}>
            {/* data-lenis-prevent: 페이지 부드러운 스크롤(Lenis) 대신 팝업 안에서 마우스 휠로 스크롤 / 스크롤바는 숨김 */}
            <div
                data-lenis-prevent
                className="max-h-[90vh] w-130 overflow-y-auto rounded-[28px] bg-white p-9 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="text-[28px] font-bold leading-[1.4] text-ink-900">게시글을 신고할까요?</h2>
                <p className="mt-3 text-[17px] leading-[1.6] text-ink-800">
                    신고 내용은 관리자가 확인한 뒤 처리해요. 허위 신고가 반복되면 이용이 제한될 수 있어요.
                </p>

                {/* 신고할 글 */}
                <div className="mt-6 rounded-2xl bg-[#F6F7F9] px-5 py-4">
                    <p className="text-sm font-semibold text-ink-300">신고할 글</p>
                    <p className="mt-1 text-[17px] font-semibold text-ink-900">{postTitle}</p>
                </div>

                {/* 신고 사유 */}
                <fieldset className="mt-7">
                    <legend className="text-lg font-semibold text-ink-900">
                        신고 사유 <span className="text-danger">*</span>
                    </legend>
                    <div className="mt-3.5 flex flex-col gap-3">
                        {POST_REPORT_REASONS.map((item) => {
                            const checked = reason === item.value;
                            return (
                                <label
                                    key={item.value}
                                    className={`flex cursor-pointer items-center gap-3 rounded-[14px] border px-4.5 py-3.5 text-[17px] ${
                                        checked ? "border-main-dark bg-[#F3F6FB] font-semibold text-ink-900" : "border-line-light bg-white text-ink-900"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="post-report-reason"
                                        value={item.value}
                                        checked={checked}
                                        onChange={() => setReason(item.value)}
                                        className="sr-only"
                                    />
                                    <span
                                        className={`size-5.5 shrink-0 rounded-full border-2 ${checked ? "border-[7px] border-main-dark" : "border-line-strong"}`}
                                    />
                                    {item.label}
                                </label>
                            );
                        })}
                    </div>
                </fieldset>

                {/* 추가 설명 */}
                <label className="mt-7 block">
                    <p className="text-lg font-semibold text-ink-900">
                        추가 설명 <span className="text-[15px] font-normal text-ink-300">(선택)</span>
                    </p>
                    <textarea
                        value={detail}
                        maxLength={MAX_DETAIL}
                        onChange={(e) => setDetail(e.target.value)}
                        placeholder="신고 사유를 자세히 적어 주세요. 기타를 선택한 경우 꼭 적어 주세요."
                        className="mt-3 h-35 w-full resize-none rounded-2xl border-[1.2px] border-line-strong bg-white px-4.75 py-4 text-[17px] text-ink-900 placeholder:text-ink-200 focus:border-sub focus:outline-none"
                    />
                    <p className="mt-1 text-right text-sm text-ink-300">{detail.length} / {MAX_DETAIL}자</p>
                </label>

                {errorMessage && <p className="mt-2 text-[15px] font-semibold text-danger">{errorMessage}</p>}

                <div className="mt-7 flex justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                    >
                        취소
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={reportMutation.isPending}
                        className="flex h-12 items-center rounded-full border border-danger bg-white px-6.5 text-lg font-bold text-danger shadow-[0px_6px_16px_0px_rgba(229,72,77,0.25)] transition-colors enabled:hover:bg-danger enabled:hover:text-white disabled:opacity-40"
                    >
                        신고하기
                    </button>
                </div>
            </div>
        </div>
    );
}
