"use client"

import { MySanction } from "@/types/sanction/sanction.type";

interface SuspensionModalProps {
    sanction: MySanction;
    onClose: () => void;
}

// 정지 일시 → "2026.12.16 17:00"
const formatDateTime = (value: string) => {
    const d = new Date(value);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// 정지된 회원이 글쓰기 버튼을 눌렀을 때 뜨는 팝업 (정지 기간 + 가장 최근 경고 사유)
export default function SuspensionModal({sanction, onClose}: SuspensionModalProps) {
    const period = sanction.is_permanent
        ? "영구 정지"
        : sanction.suspended_until
            ? `${formatDateTime(sanction.suspended_until)}까지`
            : "-";

    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50">
            <div className="w-130 rounded-[28px] bg-white p-9">
                <h2 className="text-[28px] font-bold leading-[1.4] text-ink-900">글을 작성할 수 없어요</h2>
                <p className="mt-3 text-[17px] leading-[1.6] text-ink-800">
                    경고 누적으로 글·댓글 작성이 정지된 계정이에요.
                </p>

                <dl className="mt-6 space-y-3 rounded-2xl bg-bg p-5 text-[17px] leading-[1.6]">
                    <div className="flex gap-4">
                        <dt className="w-20 shrink-0 font-semibold text-ink-700">정지 기간</dt>
                        <dd className="text-ink-900">{period}</dd>
                    </div>
                    <div className="flex gap-4">
                        <dt className="w-20 shrink-0 font-semibold text-ink-700">사유</dt>
                        <dd className="whitespace-pre-wrap text-ink-900">{sanction.latest_reason || "-"}</dd>
                    </div>
                </dl>

                <p className="mt-4 text-[15px] leading-[1.6] text-ink-400">
                    이의가 있으면 마이페이지 문의하기(기타)로 남겨 주세요.
                </p>

                <div className="mt-9 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-12 items-center rounded-full bg-main-dark px-6.5 text-lg font-bold text-white"
                    >
                        확인
                    </button>
                </div>
            </div>
        </div>
    );
}
