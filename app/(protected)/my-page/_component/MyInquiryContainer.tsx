"use client"

import { createInquiryApi, getMyInquiriesApi, getMyInquiryApi } from "@/api/inquiry/inquiry.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import {
    InquiryListItem,
    InquiryStatusLabel,
    InquiryType,
    InquiryTypeLabel,
} from "@/types/inquiry/inquiry.type";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import Pagination from "../../posts/_component/Pagination";
import { labelClass, secondaryButtonClass, sectionTitleClass } from "../edit/_component/fieldStyle";
import InquiryTypeSelect from "./InquiryTypeSelect";

const PAGE_SIZE = 10;
const MAX_TITLE = 100;
const MAX_CONTENT = 2000;
const MY_INQUIRIES_KEY = "myInquiries";

const fieldClass =
    "w-full rounded-xl border-[1.2px] border-line-strong bg-white px-4.75 text-lg text-ink-900 placeholder:text-ink-200 focus:border-sub focus:outline-none";

// 날짜 → "2026-11-04" 형식
const formatDate = (value: string | null) => {
    if (!value) return "-";
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 마이페이지 문의하기: 위쪽 문의 작성 폼 + 아래쪽 내 문의 내역(누르면 답변 펼치기)
export default function MyInquiryContainer() {
    return (
        <div className="pt-12">
            <InquiryForm />
            <MyInquiryList />
        </div>
    );
}

// ----- 문의 작성 -----
function InquiryForm() {
    const queryClient = useQueryClient();
    const [type, setType] = useState<InquiryType>("PAYMENT");
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const reset = () => {
        setType("PAYMENT");
        setTitle("");
        setContent("");
        setErrorMessage("");
    }

    const createMutation = useMutation({
        mutationFn: () => createInquiryApi({ inquiry_type: type, inquiry_title: title.trim(), inquiry_content: content.trim() }),
        onSuccess: () => {
            reset();
            queryClient.invalidateQueries({ queryKey: [MY_INQUIRIES_KEY] });
            window.alert("문의가 등록됐어요. 답변이 달리면 내 문의 내역에서 확인할 수 있어요.");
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
        <section>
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
                    <div className="mt-2.5 flex justify-between text-base text-ink-400">
                        <span>결제 문의는 결제일을 함께 적어 주시면 더 빨리 확인할 수 있어요.</span>
                        <span>{content.length.toLocaleString()} / {MAX_CONTENT.toLocaleString()}자</span>
                    </div>
                </label>
            </div>

            {errorMessage && <p className="mt-4 text-lg font-semibold text-danger">{errorMessage}</p>}

            <div className="mt-8 flex justify-end gap-2.5">
                <button type="button" onClick={reset} className={secondaryButtonClass}>취소</button>
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={createMutation.isPending}
                    className="flex h-13 items-center rounded-full bg-main-dark px-7.5 text-xl font-semibold text-white disabled:opacity-50"
                >
                    확인
                </button>
            </div>
        </section>
    );
}

// ----- 내 문의 내역 -----
function MyInquiryList() {
    const [page, setPage] = useState(1);
    const [openId, setOpenId] = useState<number | null>(null);

    const { data, isLoading, error } = useQuery({
        queryKey: [MY_INQUIRIES_KEY, page],
        queryFn: () => getMyInquiriesApi(page, PAGE_SIZE),
        placeholderData: keepPreviousData,
    });
    const pageData = data?.data;
    const inquiries = pageData?.items ?? [];

    return (
        <section className="mt-20">
            <div className="flex items-end justify-between">
                <h2 className="text-[26px] font-bold text-ink-900">내 문의 내역</h2>
                <p className="text-lg text-ink-400">총 {pageData?.total_count ?? 0}건</p>
            </div>
            <div className="mt-4 h-0.5 bg-sub" />

            {isLoading ? (
                <Loading />
            ) : error ? (
                <ErrorComponent />
            ) : inquiries.length === 0 ? (
                <p className="py-20 text-center text-lg text-ink-300">문의 내역이 없어요.</p>
            ) : (
                <ul>
                    {inquiries.map((inquiry) => (
                        <InquiryRow
                            key={inquiry.inquiry_id}
                            inquiry={inquiry}
                            open={openId === inquiry.inquiry_id}
                            onToggle={() => setOpenId(openId === inquiry.inquiry_id ? null : inquiry.inquiry_id)}
                        />
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={pageData?.total_pages} onPageChange={setPage} />
        </section>
    );
}

// 문의 한 줄 (펼치면 내 문의 내용 + 답변)
function InquiryRow({inquiry, open, onToggle}: {inquiry: InquiryListItem; open: boolean; onToggle: () => void}) {
    const answered = inquiry.inquiry_status === "ANSWERED";

    // 펼쳤을 때만 상세(답변 포함)를 불러옴
    const { data, isLoading, error } = useQuery({
        queryKey: [MY_INQUIRIES_KEY, "detail", inquiry.inquiry_id],
        queryFn: () => getMyInquiryApi(inquiry.inquiry_id),
        enabled: open,
    });
    const detail = data?.data;

    return (
        <li className="border-b border-line-light">
            <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-4 py-5 pl-4.5 pr-5 text-left">
                <span className="flex min-w-0 items-center gap-3.5">
                    <span className="shrink-0 rounded-full bg-[#F1F3F5] px-3 py-1 text-[15px] text-ink-500">
                        {InquiryTypeLabel[inquiry.inquiry_type] ?? inquiry.inquiry_type}
                    </span>
                    <span className="truncate text-lg font-semibold text-ink-900">{inquiry.inquiry_title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-4">
                    <span
                        className={`rounded-full px-3 py-1 text-sm font-bold ${
                            answered ? "bg-sub-50 text-sub-700" : "bg-[#FEF3C7] text-[#B45309]"
                        }`}
                    >
                        {InquiryStatusLabel[inquiry.inquiry_status]}
                    </span>
                    <span className="text-base text-ink-300">{formatDate(inquiry.inquiry_created_at)}</span>
                    <ChevronDown className={`size-5 text-ink-400 transition-transform ${open ? "rotate-180" : ""}`} />
                </span>
            </button>

            {open && (
                <div className="mb-5 rounded-xl bg-[#F7F9FA] px-6 py-5">
                    {isLoading ? (
                        <p className="text-base text-ink-300">불러오는 중...</p>
                    ) : error || !detail ? (
                        <p className="text-base text-danger">{error?.message ?? "문의를 불러오지 못했어요."}</p>
                    ) : (
                        <>
                            <p className="whitespace-pre-wrap text-base leading-[1.7] text-ink-700">{detail.inquiry_content}</p>
                            <div className="mt-5 border-t border-line-light pt-4">
                                {detail.inquiry_answer ? (
                                    <>
                                        <p className="text-base">
                                            <span className="font-bold text-sub-700">답변</span>
                                            <span className="ml-2.5 text-sm text-ink-300">관리자 · {formatDate(detail.inquiry_answered_at)}</span>
                                        </p>
                                        <p className="mt-2 whitespace-pre-wrap text-base leading-[1.7] text-ink-900">{detail.inquiry_answer}</p>
                                    </>
                                ) : (
                                    <p className="text-base text-ink-300">아직 답변을 준비하고 있어요.</p>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </li>
    );
}
