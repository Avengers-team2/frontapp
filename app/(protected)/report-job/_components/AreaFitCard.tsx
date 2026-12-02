"use client"

import Link from "next/link";
import { buildAnalysisResultHref, type LinkedAnalysis } from "../_lib/reportExport";
import Reveal from "./Reveal";
import ScoreRing from "./ScoreRing";

type Props = {
    analysis: LinkedAnalysis;
};

// 상권 적합도 카드 (Figma Card/상권 적합도)
export default function AreaFitCard({ analysis }: Props) {
    const subtitle = [analysis.region, analysis.industry, analysis.savedAt && `${analysis.savedAt} 저장`]
        .filter(Boolean)
        .join(" · ");

    return (
        <Reveal className="relative h-[520px] overflow-hidden rounded-[24px] border border-[#e6ebf1] bg-white">
            <div className="absolute inset-x-0 top-0 h-[6px] bg-linear-to-r from-[#5ef0dc] to-[#2bb3a3]" />
            <div className="flex h-full flex-col px-[40px] pt-[40px]">
                <span className="flex h-[28px] w-fit items-center rounded-full bg-[#eaf8f6] px-[10px] text-[13px] font-bold text-[#0b7468]">
                    상권 분석 결과
                </span>
                <h2 className="mt-[12px] text-[26px] font-bold text-[#111]">상권 적합도</h2>
                <p className="mt-[10px] truncate text-[14px] text-[#8a94a6]">{subtitle}</p>

                <div className="mt-[22px] flex gap-[36px]">
                    <ScoreRing score={analysis.score} tone="teal" />
                    {analysis.keyIndicators.length > 0 && (
                        <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-bold text-[#3a4456]">상권 핵심 지표</p>
                            <ul className="mt-[12px] flex flex-col gap-[8px]">
                                {analysis.keyIndicators.map((m) => (
                                    <li key={m.key} className="flex h-[50px] items-center justify-between rounded-[12px] bg-[#f7f9fb] px-[16px]">
                                        <div className="min-w-0">
                                            <p className="text-[13px] font-medium text-[#6b6b6b]">{m.label}</p>
                                            {m.note && <p className="mt-[2px] truncate text-[11px] text-[#9aa4b2]">{m.note}</p>}
                                        </div>
                                        <span className="shrink-0 pl-[12px] text-[17px] font-bold text-[#111]">{m.value}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <div className="mt-auto flex h-[76px] items-center justify-between border-t border-[#eef1f4]">
                    <p className="text-[13px] text-[#8a94a6]">이 점수는 상권 분석에서 나온 값이에요.</p>
                    <Link href={buildAnalysisResultHref(analysis)} className="text-[15px] font-bold text-[#0b7468] hover:underline">
                        상권 분석 결과 보기 →
                    </Link>
                </div>
            </div>
        </Reveal>
    );
}
