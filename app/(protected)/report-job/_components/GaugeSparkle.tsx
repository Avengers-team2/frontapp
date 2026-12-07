"use client"

import { Star } from "./gaugeMotion";

// 링 게이지(224px 박스, 링 192px / 두께 16px) 주변 반짝임. 박스 안에 겹쳐 놓아 쓴다.
const SIZE = 192;
const STROKE = 16;
const RING_MASK = `radial-gradient(farthest-side, transparent calc(100% - ${STROKE}px), #000 calc(100% - ${STROKE}px))`;

const STARS = [
    { left: 4, top: 60, size: 10, delay: "0s" },
    { left: 188, top: 18, size: 12, delay: "-0.6s" },
    { left: 208, top: 120, size: 10, delay: "-1.2s" },
    { left: 176, top: 200, size: 12, delay: "-1.8s" },
    { left: 22, top: 186, size: 10, delay: "-0.3s" },
];

type Props = {
    active: boolean; // 채우기가 끝나면 true
    color: string;   // 별 색
    glow: string;    // 빛 번짐 색 (rgba)
    shine: string;   // 훑는 빛 색 (rgba)
};

export default function GaugeSparkle({ active, color, glow, shine }: Props) {
    if (!active) return null;

    const shineSweep = `conic-gradient(from 0deg, transparent 0deg, transparent 300deg, ${shine} 345deg, transparent 360deg)`;

    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
            <style>{`
                @keyframes gauge-sparkle-glow {
                    0% { opacity: 0; transform: scale(0.8); }
                    40% { opacity: 0.95; transform: scale(1.15); }
                    100% { opacity: 0.4; transform: scale(1); }
                }
                @keyframes gauge-sparkle-shine {
                    0% { opacity: 0; transform: rotate(0deg); }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { opacity: 0; transform: rotate(360deg); }
                }
                @keyframes gauge-sparkle-twinkle {
                    0%, 100% { opacity: 0; transform: scale(0.3) rotate(0deg); }
                    50% { opacity: 1; transform: scale(1) rotate(45deg); }
                }
            `}</style>

            {/* 빛 번짐: 한 번 커졌다가 은은하게 남음 */}
            <span
                className="pointer-events-none absolute left-[12px] top-[12px] h-[200px] w-[200px] rounded-full opacity-0 animate-[gauge-sparkle-glow_1.4s_ease-out_forwards]"
                style={{ background: `radial-gradient(circle, transparent 40%, ${glow} 62%, transparent 74%)` }}
            />

            {/* 링 위를 한 바퀴 훑는 빛 */}
            <div
                className="pointer-events-none absolute left-[16px] top-[16px] h-[192px] w-[192px] rounded-full"
                style={{ WebkitMaskImage: RING_MASK, maskImage: RING_MASK }}
            >
                <span
                    className="pointer-events-none absolute inset-0 rounded-full opacity-0 animate-[gauge-sparkle-shine_1.8s_ease-in-out_1_forwards]"
                    style={{ background: shineSweep }}
                />
            </div>

            {/* 주변 별 */}
            {STARS.map((s, i) => (
                <span
                    key={i}
                    className="pointer-events-none absolute opacity-0 animate-[gauge-sparkle-twinkle_2.4s_ease-in-out_infinite]"
                    style={{ left: s.left, top: s.top, animationDelay: s.delay }}
                >
                    <Star size={s.size} color={color} />
                </span>
            ))}
        </div>
    );
}
