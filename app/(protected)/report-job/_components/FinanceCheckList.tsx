"use client"

import type { FinanceCheck, FinanceResult } from "../_lib/reportExport";
import { isUnreadable } from "../_lib/reportExport";
import Reveal from "./Reveal";

type Props = {
    checks: FinanceCheck[];
    fileType: string;
    onOpenOriginal: () => void; // 원본 기획서 탭으로 이동
};

const BADGE: Record<FinanceResult, { text: string; color: string; bg: string }> = {
    MATCH: { text: "일치", color: "#1d8a7d", bg: "#e6f6f3" },
    MISMATCH: { text: "불일치", color: "#c2410c", bg: "#fff3e6" },
    MISSING: { text: "근거 누락", color: "#6b6b6b", bg: "#f1f3f5" },
    UNKNOWN: { text: "", color: "#6b6b6b", bg: "#f1f3f5" },
};

const HINT: Partial<Record<FinanceResult, string>> = {
    MISMATCH: "기획서의 합계와 항목 숫자가 맞는지 확인해 주세요.",
    MISSING: "이 숫자의 근거(산출 방법)를 기획서에 적어 주세요.",
};

const IMAGE_TYPES = ["png", "jpg", "jpeg"];

export default function FinanceCheckList({ checks, fileType, onOpenOriginal }: Props) {
    // 백엔드가 준 점검 결과가 없으면 영역 전체를 숨긴다
    if (checks.length === 0) return null;

    const matchCount = checks.filter((c) => c.result === "MATCH").length;
    const mismatchCount = checks.filter((c) => c.result === "MISMATCH").length;
    const missingCount = checks.filter((c) => c.result === "MISSING").length;
    const isImage = IMAGE_TYPES.includes(fileType);

    return (
        <Reveal className="mt-[56px]">
            <h3 className="text-[24px] font-bold text-[#111]">재무 수치 점검</h3>

            {isImage && (
                <div className="mt-[20px] flex items-start gap-[12px] rounded-[14px] border border-[#cfeee8] bg-[#f0f8f7] px-[20px] py-[14px]">
                    <svg
                        className="mt-[2px] h-[24px] w-[24px] shrink-0 text-[#2bb3a3]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4" />
                        <path d="M12 8h.01" />
                    </svg>
                    <div className="text-[15px] leading-[24px] text-[#0b5e55]">
                        <p>이미지에서 읽은 숫자는 실제와 다를 수 있어요. 원본 기획서와 한 번 더 비교해 확인해 주세요.</p>
                        <button
                            type="button"
                            onClick={onOpenOriginal}
                            className="mt-[8px] h-[36px] px-[16px] rounded-full border border-[#2bb3a3] bg-white text-[14px] font-semibold text-[#0b5e55] cursor-pointer transition-colors hover:bg-[#e6f6f3]"
                        >
                            원본 기획서 보기
                        </button>
                    </div>
                </div>
            )}

            {/* 요약 */}
            <div className="mt-[20px] flex flex-wrap items-center gap-[10px]">
                <p className="text-[17px] font-semibold text-[#111]">
                    재무 수치 {checks.length}개 중 {matchCount}개가 맞아요
                </p>
                {mismatchCount > 0 && (
                    <span className="h-[28px] px-[12px] flex items-center rounded-full bg-[#fff3e6] text-[14px] font-bold text-[#c2410c]">
                        불일치 {mismatchCount}개
                    </span>
                )}
                {missingCount > 0 && (
                    <span className="h-[28px] px-[12px] flex items-center rounded-full bg-[#f1f3f5] text-[14px] font-bold text-[#6b6b6b]">
                        근거 누락 {missingCount}개
                    </span>
                )}
            </div>
            {mismatchCount > 0 && (
                <button
                    type="button"
                    onClick={onOpenOriginal}
                    className="mt-[12px] h-[40px] px-[18px] rounded-full bg-[#13284a] text-[14px] font-semibold text-white cursor-pointer transition-colors hover:bg-[#1d3a66] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                    원본 기획서 탭에서 확인하기
                </button>
            )}

            {/* 항목 카드 */}
            <ul className="mt-[20px] flex flex-col gap-[12px]">
                {checks.map((c, i) => {
                    const badge = BADGE[c.result];
                    const hint = HINT[c.result];
                    return (
                        <li key={`${c.label}-${i}`} className="rounded-[14px] border border-[#e8edf4] bg-white px-[20px] py-[16px]">
                            <div className="flex items-start justify-between gap-[12px]">
                                <p className="text-[17px] font-bold text-[#111]">{c.label}</p>
                                <span
                                    className="shrink-0 h-[28px] px-[12px] flex items-center rounded-full text-[14px] font-bold"
                                    style={{ color: badge.color, backgroundColor: badge.bg }}
                                >
                                    {c.result === "UNKNOWN" ? c.rawResult : badge.text}
                                </span>
                            </div>
                            <p className={`mt-[6px] text-[16px] ${isUnreadable(c.original) ? "text-[#6b6b6b]" : "font-semibold text-[#2b2b2b]"}`}>
                                {isUnreadable(c.original) ? "읽지 못했어요" : c.original}
                            </p>
                            {c.formula && <p className="mt-[4px] text-[13px] leading-[1.5] text-[#6b6b6b]">{c.formula}</p>}
                            {hint && <p className="mt-[10px] text-[14px] leading-[1.5] text-[#6b6b6b]">{hint}</p>}
                        </li>
                    );
                })}
            </ul>
        </Reveal>
    );
}
