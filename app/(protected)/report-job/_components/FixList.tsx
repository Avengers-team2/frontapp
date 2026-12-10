"use client"

import type { FixItem, FixTag } from "../_lib/reportExport";
import { useInView } from "./Reveal";

const TAG: Record<FixTag, { label: string; color: string; bg: string }> = {
    finance: { label: "재무", color: "#c2410c", bg: "#fff3e6" },
    area: { label: "상권", color: "#0b7468", bg: "#e6f6f3" },
    plan: { label: "기획서", color: "#1a3b71", bg: "#eaf0fa" },
};

type Props = {
    fixes: FixItem[];
    noticeCount?: number; // 위쪽 "보완하면 좋은 내용" 건수 (같은 내용은 이 목록에서 뺀다)
    compareCount?: number; // 상권 비교 탭 배지 숫자
    onOpenCompare?: () => void;
};

export default function FixList({ fixes, noticeCount = 0, compareCount = 0, onOpenCompare }: Props) {
    const { ref, inView } = useInView<HTMLOListElement>(0.05);

    return (
        <aside className="flex-1 min-w-0">
            <h3 className="text-[24px] font-bold text-[#111]">보완할 점</h3>

            {compareCount > 0 && (
                <p className="mt-[12px] text-[15px] leading-[22px] text-[#6b7684] break-keep">
                    <button type="button" onClick={onOpenCompare} className="cursor-pointer text-[#0b7468] underline">
                        상권 비교 {compareCount}개
                    </button>{" "}
                    항목도 확인해 주세요.
                </p>
            )}

            {fixes.length === 0 && noticeCount > 0 && (
                <p className="mt-[20px] text-[17px] leading-[1.55] text-[#6b6b6b] break-keep">
                    더 보완할 점은 위의 &apos;보완하면 좋은 내용&apos;에서 확인해 주세요.
                </p>
            )}

            <ol ref={ref} className="mt-[35px]">
                {fixes.map((fix, i) => (
                    <li
                        key={`${i}-${fix.item}`}
                        className={`flex gap-[20px] pb-[27px] mb-[24px] border-b border-[#e8edf4] transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                            inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-[40px]"
                        }`}
                        style={{ transitionDelay: `${100 + i * 80}ms` }}
                    >
                        <span className="shrink-0 flex items-center justify-center w-[36px] h-[36px] rounded-full bg-[#2bb3a3] text-[16px] font-bold text-white">
                            {i + 1}
                        </span>
                        <div className="pt-[2px] flex-1 min-w-0">
                            <p className="text-[20px] font-bold text-[#111] break-keep [overflow-wrap:anywhere]">
                                <span
                                    className="mr-[8px] inline-flex h-[22px] items-center rounded-full px-[8px] align-middle text-[13px] font-bold"
                                    style={{ color: TAG[fix.tag].color, backgroundColor: TAG[fix.tag].bg }}
                                >
                                    {TAG[fix.tag].label}
                                </span>
                                {fix.item}
                            </p>
                            <p className="mt-[8px] text-[17px] text-[#6b6b6b] break-keep [overflow-wrap:anywhere]">{fix.text}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </aside>
    );
}