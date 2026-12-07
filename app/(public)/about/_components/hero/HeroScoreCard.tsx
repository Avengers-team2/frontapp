"use client"

import { useHeroSpot } from "./HeroSpotContext";
import { useCountTo } from "./useCountTo";
import { BAD } from "../../_data/aboutData";

const BAD_DEEP = "#c81e1e";

// hex → rgb 보간 → hex
function lerpHex(from: string, to: string, t: number): string {
    const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const a = parse(from);
    const b = parse(to);
    return (
        "#" +
        a
            .map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0"))
            .join("")
    );
}

// 주의 막대: 60 이하 기본색, 95 이상 진한 빨강, 사이는 ease-in 보간
function warnColor(value: number): string {
    if (value <= 60) return BAD;
    if (value >= 95) return BAD_DEEP;
    const t = (value - 60) / 35;
    return lerpHex(BAD, BAD_DEEP, t * t);
}

const VERDICT_STYLE: Record<string, string> = {
    "추천": "bg-[#5ef0dc]/20 text-[#0b7468] border-[#5ef0dc]/60",
    "검토 필요": "bg-[#ffb547]/20 text-[#a2610f] border-[#ffb547]/60",
    "주의": "bg-[#ff8a6b]/20 text-[#c2412a] border-[#ff8a6b]/60",
};
const VERDICT_FALLBACK = "bg-[#13284a]/10 text-[#13284a] border-[#13284a]/20";

export default function HeroScoreCard() {
    const spot = useHeroSpot();
    const score = useCountTo(spot.score);

    return (
        <div className="w-[327px] h-[322px] pt-[28px] px-[39px] rounded-[40px] bg-white/50 border-[1px] border-[#5ef0dc]/50 backdrop-blur-[12px]">
            <p
                key={spot.spot}
                className="h-[16px] font-(family-name:--font-jetbrains-mono) font-medium text-[12px] leading-[16px] tracking-[0.12em] text-[#13284a] animate-in fade-in duration-500"
            >
                SPOT · {spot.spot}
            </p>

            <div className="flex items-end gap-[10px] mt-[12px]">
                <strong className="w-[60px] font-(family-name:--font-outfit) font-bold text-[52px] leading-[1] tracking-[-0.03em] text-black tabular-nums">
                    {score}
                </strong>
                <div className="flex items-center gap-[8px] mb-[4px] whitespace-nowrap">
                    <span className="text-[16px] text-[#666666]">/100</span>
                    <span
                        key={spot.spot}
                        className={`inline-flex items-center gap-[6px] h-[26px] px-[10px] rounded-full border-[1px] text-[13px] font-bold animate-in fade-in duration-500 motion-reduce:animate-none ${
                            VERDICT_STYLE[spot.verdict] ?? VERDICT_FALLBACK
                        }`}
                    >
                        <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-current" />
                        {spot.verdict}
                    </span>
                </div>
            </div>

            <style>{`
                @keyframes hero-warn-pulse {
                    0%, 100% { opacity: 0.5; box-shadow: 0 0 0 0 color-mix(in srgb, var(--c) 50%, transparent); }
                    50% { opacity: 1; box-shadow: 0 0 0 6px color-mix(in srgb, var(--c) 0%, transparent); }
                }
                .hero-warn-dot { animation: hero-warn-pulse 1.4s infinite; }
                @media (prefers-reduced-motion: reduce) { .hero-warn-dot { animation: none; } }
            `}</style>

            <ul className="flex flex-col gap-[12px] mt-[12px]">
                {spot.items.map((item) => {
                    const isBad = item.color === BAD;
                    const color = isBad ? warnColor(item.value) : item.color;
                    const strong = isBad && item.value >= 85;
                    return (
                        <li key={item.label}>
                            <div className="flex justify-between h-[20px] text-[15px] leading-[20px]">
                                <span className="text-[#13284a]">{item.label}</span>
                                <span
                                    className={`${strong ? "font-bold" : "font-semibold"} transition-colors duration-[800ms]`}
                                    style={{ color }}
                                >
                                    {item.status}
                                </span>
                            </div>
                            <div className="relative flex items-center w-full h-[5px] mt-[5px]">
                                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-white/80" />
                                <div
                                    className={`relative ${strong ? "h-[5px] rounded-full" : "h-[3px]"} transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)]`}
                                    style={{
                                        width: `${item.value}%`,
                                        backgroundColor: color,
                                        boxShadow: strong ? `0 0 8px ${color}66` : "none",
                                    }}
                                />
                                {strong && (
                                    <span
                                        aria-hidden="true"
                                        className="hero-warn-dot absolute top-1/2 w-[7px] h-[7px] -mt-[3.5px] -ml-[7px] rounded-full transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none"
                                        style={{ left: `${item.value}%`, backgroundColor: color, ["--c" as string]: color }}
                                    />
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}