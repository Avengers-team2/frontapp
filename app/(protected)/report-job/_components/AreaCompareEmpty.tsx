"use client"

import Link from "next/link";

// 상권 분석을 연결하지 않은 결과의 비교 탭 (Figma 미연결 · 빈 화면)
export default function AreaCompareEmpty() {
    return (
        <div className="flex h-[420px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d5dde6] bg-[#f7f9fb]">
            <span className="flex h-[72px] w-[72px] items-center justify-center rounded-[20px] bg-linear-to-br from-[#5ef0dc] to-[#2bb3a3]">
                <svg
                    className="h-[34px] w-[34px] text-white"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8Zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" />
                </svg>
            </span>
            <h3 className="mt-[28px] text-[26px] font-bold text-[#111]">상권 분석을 연결하면 기획서와 비교해 드려요</h3>
            <p className="mt-[8px] text-center text-[17px] leading-[1.6] text-[#6b6b6b]">
                저장한 상권 분석 결과와 기획서의 지역 · 업종 · 타겟 · 운영 시간 · 예상 월매출을 나란히 비교해요.
                <br />
                비교 결과는 검토 점수에 반영되지 않아요.
            </p>
            <div className="mt-[32px] flex gap-[12px]">
                <Link
                    href="/report-job"
                    className="flex h-[56px] w-[320px] items-center justify-center rounded-full bg-[#13284a] text-[16px] font-bold text-white transition-opacity hover:opacity-90"
                >
                    상권 분석 연결하고 다시 검토하기
                </Link>
                <Link
                    href="/analysis"
                    className="flex h-[56px] w-[200px] items-center justify-center rounded-full border border-[#e3e8ef] bg-white text-[16px] font-bold text-[#13284a] transition-colors hover:bg-[#f7f9fb]"
                >
                    새 상권 분석하기
                </Link>
            </div>
        </div>
    );
}
