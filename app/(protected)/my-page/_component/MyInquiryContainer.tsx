"use client"

import { cancelMyInquiryApi, getMyInquiriesApi, getMyInquiryApi } from "@/api/inquiry/inquiry.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import {
    InquiryListItem,
    InquiryStatusLabel,
    InquiryTypeLabel,
} from "@/types/inquiry/inquiry.type";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import Pagination from "../../posts/_component/Pagination";
import DeleteConfirmModal from "./DeleteConfirmModal";
import MyPageToast from "./MyPageToast";
import useToast from "./useToast";

const PAGE_SIZE = 10;
export const MY_INQUIRIES_KEY = "myInquiries";
export const INQUIRY_CREATED_FLAG = "inquiryCreated"; // 작성 화면에서 등록 후 돌아왔을 때 알림을 띄우기 위한 표시

// 날짜 → "2026-11-04" 형식
const formatDate = (value: string | null) => {
    if (!value) return "-";
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 마이페이지 문의하기: 내 문의 내역(누르면 답변 펼치기) + [문의 작성하기] 버튼 → /my-page/inquiry/write
export default function MyInquiryContainer() {
    return (
        <div className="pt-12">
            <MyInquiryList />
        </div>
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

    // 작성 화면에서 등록하고 돌아왔으면 알림 한 번 띄우기
    const { message, showToast } = useToast();
    useEffect(() => {
        try {
            if (sessionStorage.getItem(INQUIRY_CREATED_FLAG)) {
                sessionStorage.removeItem(INQUIRY_CREATED_FLAG);
                showToast("문의를 등록했어요");
            }
        } catch {}
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <section>
            <MyPageToast message={message} compact />
            <div className="flex items-end justify-between">
                <div className="flex items-end gap-4">
                    <h2 className="text-[26px] font-bold text-ink-900">내 문의 내역</h2>
                    <p className="text-lg text-ink-400">총 {pageData?.total_count ?? 0}건</p>
                </div>
                <Link
                    href="/my-page/inquiry/write"
                    className="flex h-12 items-center rounded-full border border-main-dark bg-white px-6.5 text-lg font-bold text-main-dark transition-colors hover:bg-main-dark hover:text-white"
                >
                    문의 작성하기
                </Link>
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
                            onCanceled={() => showToast("문의를 취소했어요")}
                        />
                    ))}
                </ul>
            )}

            <Pagination page={page} totalPages={pageData?.total_pages} onPageChange={setPage} />
        </section>
    );
}

// 문의 한 줄 (펼치면 내 문의 내용 + 답변)
function InquiryRow({inquiry, open, onToggle, onCanceled}: {inquiry: InquiryListItem; open: boolean; onToggle: () => void; onCanceled: () => void}) {
    const answered = inquiry.inquiry_status === "ANSWERED";
    const canceled = inquiry.inquiry_status === "CANCELED";
    const queryClient = useQueryClient();
    const [confirmOpen, setConfirmOpen] = useState(false);

    // 문의 취소 → 1) 취소 API 2) 목록·상세 다시 불러오기 3) 팝업 닫고 알림
    const cancelMutation = useMutation({
        mutationFn: () => cancelMyInquiryApi(inquiry.inquiry_id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [MY_INQUIRIES_KEY] });
            setConfirmOpen(false);
            onCanceled();
        },
        onError: (err) => {
            setConfirmOpen(false);
            window.alert(err.message);
            queryClient.invalidateQueries({ queryKey: [MY_INQUIRIES_KEY] }); // 그 사이 답변이 달렸을 수 있어서 최신 상태로
        },
    });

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
                    <span className="shrink-0 rounded-full bg-surface px-3 py-1 text-[15px] text-ink-500">
                        {InquiryTypeLabel[inquiry.inquiry_type] ?? inquiry.inquiry_type}
                    </span>
                    <span className="truncate text-lg font-semibold text-ink-900">{inquiry.inquiry_title}</span>
                </span>
                <span className="flex shrink-0 items-center gap-4">
                    <span
                        className={`rounded-full px-3 py-1 text-sm font-bold ${
                            answered ? "bg-sub-50 text-sub-700" : canceled ? "bg-surface text-ink-400" : "bg-[#FEF3C7] text-[#B45309]"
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
                                ) : canceled ? (
                                    <p className="text-base text-ink-300">취소한 문의예요.</p>
                                ) : (
                                    <div className="flex items-center justify-between gap-4">
                                        <p className="text-base text-ink-300">아직 답변을 준비하고 있어요.</p>
                                        <button
                                            type="button"
                                            onClick={() => setConfirmOpen(true)}
                                            className="shrink-0 rounded-full border border-line bg-white px-4.5 py-2 text-base font-semibold text-ink-500 hover:border-danger hover:text-danger"
                                        >
                                            문의 취소
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}

            {confirmOpen && (
                <DeleteConfirmModal
                    title="문의를 취소할까요?"
                    cancelLabel="닫기"
                    confirmLabel="문의 취소"
                    isPending={cancelMutation.isPending}
                    onCancel={() => setConfirmOpen(false)}
                    onConfirm={() => cancelMutation.mutate()}
                />
            )}
        </li>
    );
}
