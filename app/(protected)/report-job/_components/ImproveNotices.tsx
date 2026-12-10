"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { NOTICE_TITLE, type Notice, type NoticeType } from "../_lib/reportExport";
import Reveal from "./Reveal";

type Props = {
    notices: Notice[]; // 백엔드가 준 순서 그대로
};

const SHOWN = 5; // 처음에 보여 줄 개수, 나머지는 "더 보기"

// 유형 태그 색 (빠진 항목만 붉은색)
const TAG: Record<NoticeType, { color: string; bg: string }> = {
    ITEM_MISSING: { color: "#b42318", bg: "#fdecec" },
    UNREADABLE_CONTENT: { color: "#1a3b71", bg: "#eaf0fa" },
    FINANCE_MISSING: { color: "#c2410c", bg: "#fff3e6" },
    FINANCE_MISMATCH: { color: "#c2410c", bg: "#fff3e6" },
    ITEM_TOO_SHORT: { color: "#c2410c", bg: "#fff3e6" },
    NO_NUMBERS: { color: "#c2410c", bg: "#fff3e6" },
    HEADING_MISMATCH: { color: "#c2410c", bg: "#fff3e6" },
};

// 점수 영역 바로 아래의 "보완하면 좋은 내용" (안내가 0건이면 아예 그리지 않는다)
export default function ImproveNotices({ notices }: Props) {
    const router = useRouter();
    const [expanded, setExpanded] = useState(false);
    if (notices.length === 0) return null;

    const shown = expanded ? notices : notices.slice(0, SHOWN);
    const hidden = notices.length - SHOWN;

    return (
        <Reveal className="mt-[56px]">
            <h3 className="text-[24px] font-bold text-[#111]">보완하면 좋은 내용 {notices.length}건</h3>

            <ul className="mt-[20px] grid gap-[14px] lg:grid-cols-2">
                {shown.map((n, i) => (
                    <li key={`${n.type}-${n.label}-${i}`} className="rounded-[14px] border border-[#e8edf4] bg-white px-[22px] py-[18px]">
                        <span
                            className="inline-flex h-[24px] items-center rounded-full px-[10px] text-[13px] font-bold"
                            style={{ color: TAG[n.type].color, backgroundColor: TAG[n.type].bg }}
                        >
                            {NOTICE_TITLE[n.type]}
                        </span>
                        <p className="mt-[10px] text-[19px] font-bold text-[#111] break-keep [overflow-wrap:anywhere]">{n.label}</p>
                        <p className="mt-[6px] text-[16px] leading-[1.55] text-[#2b2b2b] break-keep [overflow-wrap:anywhere]">{n.message}</p>
                        {n.guide && <p className="mt-[6px] text-[15px] leading-[1.55] text-[#6b6b6b] break-keep [overflow-wrap:anywhere]">{n.guide}</p>}
                    </li>
                ))}
            </ul>

            <div className="mt-[20px] flex flex-wrap items-center justify-between gap-[12px]">
                {hidden > 0 ? (
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        className="h-[44px] px-[8px] text-[16px] font-semibold text-[#0b7468] cursor-pointer transition-colors hover:text-[#075a51]"
                    >
                        {expanded ? "접기" : `더 보기 (${hidden}건)`}
                    </button>
                ) : (
                    <span />
                )}
                <button
                    type="button"
                    onClick={() => router.push("/report-job")}
                    className="h-[50px] px-[20px] rounded-full border border-[#13284a] bg-white text-[16px] font-bold text-[#13284a] cursor-pointer transition-colors hover:bg-[#f1f5fb]"
                >
                    보완해서 다시 올리기
                </button>
            </div>
        </Reveal>
    );
}
