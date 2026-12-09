"use client"

import { useId } from "react";
import { useInView } from "./Reveal";
import { useCountUp, usePrefersReducedMotion } from "./gaugeMotion";
import GaugeSparkle from "./GaugeSparkle";

type Props = {
    score: number | null;
    tone: "teal" | "amber";
};

const SIZE = 192;
const STROKE = 16;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

const TONES = {
    teal: { from: "#5ef0dc", to: "#2bb3a3", halo: "rgba(94,240,220,0.22)", star: "#5ef0dc", glow: "rgba(94,240,220,0.55)", shine: "rgba(255,255,255,0.9)" },
    amber: { from: "#ffc25c", to: "#f5a524", halo: "rgba(245,165,36,0.22)", star: "#f5a524", glow: "rgba(245,165,36,0.55)", shine: "rgba(255,248,230,0.95)" },
};

// 카드용 점수 링 (224px 광채 + 192px 링 + 144px 구슬)
export default function ScoreRing({ score, tone }: Props) {
    const { ref, inView } = useInView<HTMLDivElement>(0.1);
    const gid = useId();
    const t = TONES[tone];
    const hasScore = score !== null;
    const target = hasScore ? Math.max(0, Math.min(100, score)) : 0;
    const reduced = usePrefersReducedMotion();
    // 점수가 없으면 아무것도 움직이지 않음 / 모션 줄이기면 최종 값을 바로 보여 줌
    const { value, done } = useCountUp(target, inView && hasScore, { instant: reduced });

    return (
        <div ref={ref} className="relative h-[224px] w-[224px] shrink-0">
            <div
                className="absolute inset-0 rounded-full"
                style={{ background: `radial-gradient(circle, ${t.halo} 0%, transparent 70%)` }}
            />
            <GaugeSparkle active={done && !reduced} color={t.star} glow={t.glow} shine={t.shine} />
            <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute left-[16px] top-[16px] -rotate-90">
                <defs>
                    <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={t.from} />
                        <stop offset="100%" stopColor={t.to} />
                    </linearGradient>
                </defs>
                <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="#eef1f4" strokeWidth={STROKE} />
                {hasScore && <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={R}
                    fill="none"
                    stroke={`url(#${gid})`}
                    strokeWidth={STROKE}
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - value / 100)}
                />}
            </svg>
            <div
                className="absolute left-[40px] top-[40px] flex h-[144px] w-[144px] flex-col items-center justify-center rounded-full"
                style={{ background: "radial-gradient(circle at 35% 28%, #2a5d6e 0%, #13284a 62%, #0b1a33 100%)" }}
            >
                <span className="font-(family-name:--font-outfit) text-[56px] font-semibold leading-none text-white tabular-nums">
                    {hasScore ? Math.round(value) : "-"}
                </span>
                <span className="mt-[8px] text-[12px] font-medium text-white/70">100점 기준</span>
            </div>
        </div>
    );
}
