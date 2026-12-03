"use client"

import { isWeak, type ReportResult } from "../_lib/reportExport";
import Reveal from "./Reveal";
import ScoreRing from "./ScoreRing";

type Props = {
    data: ReportResult;
};

// 기획서 완성도 카드 (Figma Card/기획서 완성도)
export default function PlanScoreCard({ data }: Props) {
    const weak = data.items.filter((i) => isWeak(i.score));

    return (
        <Reveal delay={150} className="relative h-[520px] overflow-hidden rounded-[24px] border border-[#e6ebf1] bg-white">
            <div className="absolute inset-x-0 top-0 h-[6px] bg-linear-to-r from-[#13284a] to-[#2bb3a3]" />
            <div className="flex h-full flex-col px-[40px] pt-[40px]">
                <span className="flex h-[28px] w-fit items-center rounded-full bg-[#eef2f8] px-[10px] text-[13px] font-bold text-[#13284a]">
                    기획서 AI 검토
                </span>
                <h2 className="mt-[12px] text-[26px] font-bold text-[#111]">기획서 완성도</h2>
                <p className="mt-[10px] truncate text-[14px] text-[#8a94a6]">
                    {data.fileName} · {data.items.length}개 항목 · 항목별 100점
                </p>

                <div className="mt-[22px] flex gap-[36px]">
                    <ScoreRing score={data.total} tone={data.total >= 75 ? "teal" : "amber"} />
                    <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold text-[#3a4456]">항목별 점수</p>
                        <ul className="mt-[12px] flex flex-col gap-[6px]">
                            {data.items.map((item) => {
                                const w = isWeak(item.score);
                                return (
                                    <li key={item.name} className="h-[32px]">
                                        <div className="flex items-baseline justify-between">
                                            <span className="truncate text-[14px] font-medium text-[#3a4456]" title={item.name}>
                                                {item.shortName}
                                            </span>
                                            <span
                                                className={`font-(family-name:--font-outfit) text-[17px] font-semibold leading-none ${
                                                    w ? "text-[#b9770e]" : "text-[#0b7468]"
                                                }`}
                                            >
                                                {item.score}
                                            </span>
                                        </div>
                                        <div className="mt-[5px] h-[6px] rounded-[3px] bg-[#eef1f4]">
                                            <div
                                                className={`h-full rounded-[3px] ${w ? "bg-[#f5a524]" : "bg-[#2bb3a3]"}`}
                                                style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }}
                                            />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>

                <div className="mt-auto flex h-[76px] items-center gap-[12px] border-t border-[#eef1f4]">
                    {weak.length > 0 ? (
                        <>
                            <span className="flex h-[28px] shrink-0 items-center rounded-full bg-[#fff4df] px-[10px] text-[13px] font-bold text-[#b9770e]">
                                보완할 항목 {weak.length}개
                            </span>
                            <span className="truncate text-[13px] text-[#5b6577]">{weak.map((i) => i.shortName).join(", ")}</span>
                        </>
                    ) : (
                        <>
                            <span className="flex h-[28px] shrink-0 items-center rounded-full bg-[#e6f8f5] px-[10px] text-[13px] font-bold text-[#0b7468]">
                                보완할 항목 없음
                            </span>
                            <span className="text-[13px] text-[#5b6577]">모든 항목이 기준 점수를 넘었어요.</span>
                        </>
                    )}
                </div>
            </div>
        </Reveal>
    );
}
