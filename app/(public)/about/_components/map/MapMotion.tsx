"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import "./MapMotion.css";

const IMG = "/assets/images/about/map-section";
const TABS = ["경쟁", "고객", "매출"] as const;

// 반경 원: 안쪽부터 차례로 (중심 833,384)
const RINGS = [
    { r: 49, delay: 0.5 },
    { r: 96, delay: 0.65 },
    { r: 137, delay: 0.8 },
];

// 주변 점포 점. order 는 나타나는 순서(무작위처럼 보이게 고정값)
const ORANGE = [
    { x: 863, y: 318, order: 3 }, { x: 803, y: 329, order: 7 }, { x: 915, y: 352, order: 0 },
    { x: 764, y: 367, order: 5 }, { x: 743, y: 412, order: 8 }, { x: 788, y: 434, order: 2 },
    { x: 818, y: 467, order: 6 }, { x: 878, y: 458, order: 1 }, { x: 898, y: 419, order: 4 },
];
const TEAL = [
    { x: 721, y: 337, order: 9 }, { x: 945, y: 397, order: 11 },
    { x: 713, y: 479, order: 10 }, { x: 936, y: 485, order: 12 },
];

const BARS = [
    { w: 87, orange: false }, { w: 82, orange: false }, { w: 75, orange: false },
    { w: 60, orange: true }, { w: 66, orange: false },
];

const px = (n: number) => `${n}px`;

export default function MapMotion() {
    const rootRef = useRef<HTMLDivElement>(null);
    const [play, setPlay] = useState(false);
    const [tab, setTab] = useState(0);
    const [score, setScore] = useState(0);

    // 화면에 30% 보이면 1회 재생
    useEffect(() => {
        const el = rootRef.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([e]) => {
                if (e.isIntersecting) {
                    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setScore(92);
                    setPlay(true);
                    io.disconnect();
                }
            },
            { threshold: 0.3 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // 숫자 카운트업 + 탭 순환
    useEffect(() => {
        if (!play) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) return;
        let raf = 0;
        let interval: ReturnType<typeof setInterval> | undefined;
        const start = window.setTimeout(() => {
            const t0 = performance.now();
            const tick = (now: number) => {
                const p = Math.min((now - t0) / 1200, 1);
                setScore(Math.round(92 * (1 - Math.pow(1 - p, 3))));
                if (p < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        }, 1100);
        const tabStart = window.setTimeout(() => {
            interval = setInterval(() => setTab((t) => (t + 1) % 3), 3000);
        }, 2600);
        return () => {
            clearTimeout(start);
            clearTimeout(tabStart);
            cancelAnimationFrame(raf);
            if (interval) clearInterval(interval);
        };
    }, [play]);

    const orangeOn = (i: number) => tab === 0 || (tab === 2 && i % 2 === 1);
    const tealOn = tab === 1;
    const cls = (...c: string[]) => c.join(" ");

    return (
        <div ref={rootRef} className={cls("absolute inset-0 pointer-events-none", play ? "mm-play" : "")}>
            <div className="absolute top-[135px] left-1/2 -translate-x-1/2 w-[1440px] h-[807px]">
                {/* 글로우 */}
                <div
                    aria-hidden="true"
                    className={cls("absolute left-[587px] top-[134px] w-[688px] h-[512px]", "mm-item", "mm-panel")}
                    style={{ background: "radial-gradient(closest-side, rgba(43,179,163,0.8) 0%, rgba(43,179,163,0.65) 60%, rgba(43,179,163,0) 100%)" }}
                />

                {/* 1. 지도 패널 */}
                <div className={cls("absolute left-[698px] top-[236px] w-[468px] h-[307px]", "mm-item", "mm-panel")}>
                    <Image src={`${IMG}/map-panel.png`} alt="" unoptimized width={468} height={307} className="max-w-none w-[468px] h-[307px]" />
                </div>

                {/* 2·4·펄스. 반경 원, 점, 펄스 (SVG) */}
                <svg className="absolute left-0 top-0" width="1440" height="807" viewBox="0 0 1440 807" fill="none" aria-hidden="true">
                    {RINGS.map((c, i) => (
                        <circle
                            key={c.r}
                            className={cls("mm-item", "mm-ring")}
                            cx="833" cy="384" r={c.r}
                            style={{ "--r": px(c.r), "--d": `${c.delay}s` } as React.CSSProperties}
                            stroke={i === 0 ? "#4fd8c8" : "rgba(79,216,200,0.55)"}
                            strokeWidth={i === 0 ? 1.5 : 1}
                            strokeDasharray={i === 0 ? undefined : i === 1 ? "4 4" : "3 5"}
                            fill={i === 0 ? "rgba(43,179,163,0.14)" : "none"}
                        />
                    ))}
                    <circle className={"mm-pulse"} cx="833" cy="388" r="8" fill="none" stroke="#4fd8c8" strokeWidth="1.5" />
                    {ORANGE.map((d, i) => (
                        <g key={`o${i}`} className={cls("mm-emph", orangeOn(i) ? "mm-emphOn" : "mm-emphOff")}>
                            <circle
                                className={cls("mm-item", "mm-dot")}
                                cx={d.x} cy={d.y} r="5"
                                style={{ "--r": "5px", "--d": `${0.8 + d.order * 0.05}s` } as React.CSSProperties}
                                fill="#f5a524" stroke="#ffd08a" strokeWidth="1.5"
                            />
                        </g>
                    ))}
                    {TEAL.map((d, i) => (
                        <g key={`t${i}`} className={cls("mm-emph", tealOn ? "mm-emphOn" : "mm-emphOff")}>
                            <circle
                                className={cls("mm-item", "mm-dot")}
                                cx={d.x} cy={d.y} r="3"
                                style={{ "--r": "3px", "--d": `${0.8 + d.order * 0.05}s` } as React.CSSProperties}
                                fill="#2bb3a3"
                            />
                        </g>
                    ))}
                </svg>

                {/* 3. 중앙 핀 */}
                <div className={cls("absolute left-[811px] top-[340px] w-[45px] h-[52px]", "mm-item", "mm-pin")}>
                    <Image src={`${IMG}/pin-center.png`} alt="" unoptimized width={45} height={52} className="max-w-none w-[45px] h-[52px]" />
                </div>

                {/* 5. 반경 라벨 칩 */}
                <div
                    className={cls("absolute left-[886px] top-[282px] flex items-center justify-center w-[69px] h-[22px] rounded-full bg-[#0f2a4a] border-[1px] border-[#2bb3a3]/60 text-[11px] font-medium text-[#5be0d0]", "mm-item", "mm-chip")}
                >
                    반경 300m
                </div>

                {/* 6. 하단 탭 */}
                <div
                    className={cls("absolute left-[716px] top-[500px] flex items-center justify-center w-[143px] h-[28px] rounded-full bg-[#0f2a4a]/70 border-[1px] border-white/15", "mm-item", "mm-tabs")}
                >
                    {TABS.map((t, i) => (
                        <span
                            key={t}
                            className={cls(
                                "flex items-center justify-center w-[44px] h-[22px] rounded-full text-[11px] font-medium",
                                "mm-tab",
                                tab === i ? "bg-[#2bb3a3] text-white" : "bg-transparent text-[#9db3c9]"
                            )}
                        >
                            {t}
                        </span>
                    ))}
                </div>

                {/* 7. 점수 카드 */}
                <div
                    className={cls("absolute left-[997px] top-[259px] w-[151px] h-[263px] rounded-[14px] bg-gradient-to-b from-white to-[#e9eef0] shadow-[0_10px_30px_rgba(0,0,0,0.3)]", "mm-item", "mm-score")}
                >
                    <svg className="absolute left-[27px] top-[21px]" width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden="true">
                        <circle cx="48" cy="48" r="42" stroke="#e3e9ec" strokeWidth="3.5" />
                        <circle
                            className={"mm-gauge"}
                            cx="48" cy="48" r="42" stroke="#12907d" strokeWidth="3.5" strokeLinecap="round"
                            pathLength={100} strokeDasharray="100" transform="rotate(-90 48 48)"
                        />
                    </svg>
                    <span className="absolute left-0 top-[46px] w-[151px] text-center text-[24px] leading-[30px] font-bold text-[#0b1b33]">{score}</span>
                    <span className="absolute left-0 top-[76px] w-[151px] text-center text-[10px] leading-[14px] text-[#5b6b7e]">종합 적합도</span>
                    {BARS.map((b, i) => (
                        <div key={i} className="absolute left-[27px] w-[102px] h-[3px] rounded-full bg-[#eef1f3]" style={{ top: px(136 + i * 21.25) }}>
                            <div
                                className={cls("h-[3px] rounded-full", "mm-bar", b.orange ? "bg-[#e8a23a]" : "bg-[#0f8a78]")}
                                style={{ "--w": px(Math.round((102 * b.w) / 100)), "--d": `${1.4 + i * 0.12}s` } as React.CSSProperties}
                            />
                        </div>
                    ))}
                </div>

                {/* 9. 연결선 */}
                <svg className="absolute left-0 top-0" width="1440" height="807" viewBox="0 0 1440 807" fill="none" aria-hidden="true">
                    <path className={cls("mm-item", "mm-line")} d="M763 376 H626 V437" pathLength={1} strokeDasharray="1" stroke="#8aa4b8" strokeWidth="1" />
                    <path className={cls("mm-item", "mm-line")} d="M1141 333 H1278 V271" pathLength={1} strokeDasharray="1" stroke="#8aa4b8" strokeWidth="1" />
                    {[[763, 376], [626, 437], [1141, 333], [1278, 271]].map(([x, y]) => (
                        <circle key={`${x}-${y}`} className={cls("mm-item", "mm-lineEnd")} cx={x} cy={y} r="2.5" fill="#2bb3a3" />
                    ))}
                </svg>

                {/* 8. 기능 카드 3개 (떠다님: 바깥은 진입, 안쪽은 float) */}
                <FeatureCard
                    box="left-[500px] top-[438px] w-[170px] h-[196px]" delay={2}
                    fd="0s" iconBox="left-[53px] top-0" icon="icon-pin.svg" iw={65} ih={78} dy={6}
                    title="주변 경쟁 상점 확인하기" desc={["후보 위치 주변 경쟁 상점을", "지도에서 바로 확인해요."]}
                    textBox="left-0 top-[134px] w-[159px] text-right"
                />
                <FeatureCard
                    box="left-[1189px] top-[74px] w-[160px] h-[200px]" delay={2.15}
                    fd="-2s" iconBox="left-[10px] top-[83px]" icon="icon-donut.svg" iw={81} ih={81} dy={4.5}
                    title="점수 근거 한눈에" desc={["폐업률 · 임대료 위험까지", "한눈에 확인할 수 있어요"]}
                    textBox="left-0 top-0 w-[160px] text-left"
                />
                <FeatureCard
                    box="left-[1127px] top-[486px] w-[170px] h-[210px]" delay={2.3}
                    fd="-4s" iconBox="left-0 top-0" icon="icon-bars.svg" iw={70} ih={67} dy={-2}
                    title="탭으로 한 화면 비교" desc={["경쟁 · 고객 · 매출을", "한 화면에서 비교해요."]}
                    textBox="left-[3px] top-[134px] w-[167px] text-left"
                />
            </div>
        </div>
    );
}

interface FeatureProps {
    box: string; delay: number; fd: string; iconBox: string;
    icon: string; iw: number; ih: number; dy: number;
    title: string; desc: string[]; textBox: string;
}

function FeatureCard({ box, delay, fd, iconBox, icon, iw, ih, dy, title, desc, textBox }: FeatureProps) {
    // 카드(114x114) 위치는 iconBox 로, 텍스트는 textBox 로 직접 지정
    return (
        <div className={`absolute ${box} ${"mm-item"} ${"mm-feature"}`} style={{ "--d": `${delay}s` } as React.CSSProperties}>
            <div className={`relative w-full h-full ${"mm-float"}`} style={{ "--fd": fd } as React.CSSProperties}>
                <div
                    className={`absolute ${iconBox} w-[114px] h-[114px] rounded-[10px] bg-gradient-to-b from-[#fafafa] to-[#eceeef] shadow-[0_12px_32px_rgba(0,0,0,0.35)] flex items-center justify-center`}
                >
                    <Image
                        src={`${IMG}/${icon}`} alt="" unoptimized width={iw} height={ih}
                        className="max-w-none"
                        style={{ width: px(iw), height: px(ih), transform: `translateY(${dy}px)` }}
                    />
                </div>
                <div className={`absolute ${textBox}`}>
                    <p className="text-[16px] leading-[22px] font-bold text-white">{title}</p>
                    <p className="mt-[6px] text-[12px] leading-[17px] text-[#dbe5ef]">
                        {desc[0]}<br />{desc[1]}
                    </p>
                </div>
            </div>
        </div>
    );
}
