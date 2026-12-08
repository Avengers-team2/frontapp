"use client";

import { useEffect, useRef, useState } from "react";
import "./HeroWidget.css";

/*
 * 메인 히어로 슬라이드별 HUD 위젯.
 * 시안은 1440×907 프레임에 영상(1280×720)을 cover 로 놓은 화면이다.
 * 시안 좌표 → 영상 비율 좌표 → 실제 화면 px(cover 크롭 반영)로 바꿔 배치한다.
 *
 * - 슬라이드 2: 카메라가 거의 고정이라 앵커 + 연결선으로 대상에 "붙임"
 * - 슬라이드 1·3: 카메라가 움직여 대상 위치가 변하므로 카드만 오른쪽 80px / 아래 120px 에 "고정"
 */

const VIDEO_W = 1280;
const VIDEO_H = 720;
const DESIGN_W = 1440;
const DESIGN_H = 907;

const cls = (...c: string[]) => c.join(" ");
const css = (v: Record<string, string>) => v as React.CSSProperties;

// 시안 좌표 → 영상 비율(0~1)
function designToVideo(x: number, y: number) {
    const s = Math.max(DESIGN_W / VIDEO_W, DESIGN_H / VIDEO_H);
    const ox = (DESIGN_W - VIDEO_W * s) / 2;
    const oy = (DESIGN_H - VIDEO_H * s) / 2;
    return { u: (x - ox) / (VIDEO_W * s), v: (y - oy) / (VIDEO_H * s) };
}

// 영상 비율 → 실제 화면 px (object-fit: cover, object-position: center)
function videoToScreen(u: number, v: number, W: number, H: number) {
    const s = Math.max(W / VIDEO_W, H / VIDEO_H);
    const ox = (W - VIDEO_W * s) / 2;
    const oy = (H - VIDEO_H * s) / 2;
    return { x: ox + u * VIDEO_W * s, y: oy + v * VIDEO_H * s };
}

function mapPoint(x: number, y: number, W: number, H: number) {
    const { u, v } = designToVideo(x, y);
    return videoToScreen(u, v, W, H);
}

const CARD =
    "absolute bg-[rgba(11,26,43,0.62)] backdrop-blur-[18px] border-[1px] border-[rgba(43,179,163,0.55)] shadow-[0_12px_32px_rgba(0,0,0,0.35)] font-sans";

// 앵커/연결선/카드가 나오는 시각 (문구가 나온 뒤 0.4s 후 ≈ 1.7s)
const T_ANCHOR = 1.7;
const T_LINE = T_ANCHOR + 0.25;
const T_CARD = T_LINE + 0.5;
const T_FIXED_CARD = T_ANCHOR;

// ---------- 슬라이드 1: 자리 리포트 카드 ----------
const REPORT_ROWS = [
    { label: "폐업 위험", value: "보통", color: "#f2a05a", pct: 57 },
    { label: "임대료", value: "상승 중", color: "#ff8a6b", pct: 72 },
    { label: "경쟁", value: "치열", color: "#ff8a6b", pct: 82 },
    { label: "지원사업", value: "3건 가능", color: "#5fe0c8", pct: 62 },
];

function ReportCard({ pos, delay }: { pos: React.CSSProperties; delay: number }) {
    return (
        <div className={cls(CARD, "w-[296px] h-[262px] rounded-[18px]", "hw-item", "hw-card")} style={{ ...pos, "--d": `${delay}s`, "--fp": "5.6s", "--fd": "0s" } as React.CSSProperties}>
            <p className="absolute left-[22px] top-[20px] text-[11px] leading-[14px] text-[#5fe0c8]">SPOT · 강남 신사동 가로수길</p>
            <p className="absolute left-[22px] top-[38px] text-[19px] leading-[26px] font-bold text-white">이 자리 리포트</p>
            {REPORT_ROWS.map((r, i) => (
                <div key={r.label} className="absolute left-[22px] w-[252px]" style={{ top: `${86 + i * 43}px` }}>
                    <div className="flex items-center justify-between text-[13px] leading-[18px]">
                        <span className="text-[#c9d3df]">{r.label}</span>
                        <span className="font-bold" style={{ color: r.color }}>{r.value}</span>
                    </div>
                    <div className="mt-[7px] w-[252px] h-[3px] rounded-full bg-[rgba(255,255,255,0.14)]">
                        <div
                            className={cls("relative h-[3px] rounded-full overflow-hidden", "hw-fill")}
                            style={css({ "--w": `${Math.round((252 * r.pct) / 100)}px`, "--d": `${delay + 0.4}s`, "--sd": `${i * 0.2}s`, backgroundColor: r.color })}
                        >
                            {/* 채워진 부분 위로 지나가는 빛줄기 (translateX 만 사용) */}
                            <span className="hw-sheen absolute left-0 top-0 w-[40px] h-[3px]" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// ---------- 슬라이드 3: 지도 태그 ----------
const GAUGE_OFF = 28; // 진행 호: 100 - 28 = 72%
const GAUGE_END = ((-90 + (100 - GAUGE_OFF) * 3.6) * Math.PI) / 180;
const GAUGE_DOT = { x: 24 + 21 * Math.cos(GAUGE_END), y: 24 + 21 * Math.sin(GAUGE_END) };

function MapTag({ pos, delay }: { pos: React.CSSProperties; delay: number }) {
    return (
        <div className={cls(CARD, "w-[236px] h-[76px] rounded-[16px]", "hw-item", "hw-card")} style={{ ...pos, "--d": `${delay}s`, "--fp": "5.2s", "--fd": "0s" } as React.CSSProperties}>
            <svg className="absolute left-[14px] top-[12px] overflow-visible" width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="21" stroke="rgba(255,255,255,0.14)" strokeWidth="4" />
                <circle
                    className={"hw-gaugeArc"}
                    cx="24" cy="24" r="21" stroke="#5fe0c8" strokeWidth="4" strokeLinecap="round"
                    pathLength={100} strokeDasharray="100" transform="rotate(-90 24 24)"
                    style={css({ "--off": `${GAUGE_OFF}`, "--d": `${delay + 0.4}s` })}
                />
                {/* 진행 호 끝의 빛 점: 호가 다 그려진 뒤 나타나 opacity 로 숨쉰다 */}
                <g className="hw-dotIn" style={css({ "--d": `${delay + 0.4}s` })}>
                    <circle className="hw-dot" cx={GAUGE_DOT.x} cy={GAUGE_DOT.y} r="3" fill="#d6fff6" />
                </g>
            </svg>
            <span className="absolute left-[14px] top-[27px] w-[48px] text-center text-[17px] leading-[22px] font-bold text-white">72</span>
            <p className="absolute left-[74px] top-[16px] text-[16px] leading-[22px] font-bold text-white">신사동 · 카페</p>
            <p className="absolute left-[74px] top-[40px] text-[13px] leading-[18px] font-semibold text-[#f2a05a]">검토 필요</p>
        </div>
    );
}

// ---------- 슬라이드 2: 상태 칩 3개 (앵커로 붙임) ----------
const CHIP_W = 132;
const CHIP_H = 64;
const CHIPS = [
    { label: "상권 안정성", value: "유지", color: "#5fe0c8", chip: [912, 152], anchor: [1075, 228] },
    { label: "폐업 위험", value: "보통", color: "#f2a05a", chip: [700, 326], anchor: [875, 405] },
    { label: "임대료 리스크", value: "주의", color: "#ff8a6b", chip: [1232, 396], anchor: [1180, 470] },
];

// 칩 3개 떠다니기: 주기와 시작 지연을 조금씩 다르게
const FLOAT_PERIODS = ["5s", "5.6s", "6.2s"];
const FLOAT_DELAYS = ["0s", "1.2s", "2.4s"];

function Chips({ W, H }: { W: number; H: number }) {
    return (
        <>
            <svg className="absolute left-0 top-0" width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none" aria-hidden="true">
                {CHIPS.map((c, i) => {
                    const a = mapPoint(c.anchor[0], c.anchor[1], W, H);
                    const p = mapPoint(c.chip[0], c.chip[1], W, H);
                    const midY = p.y + CHIP_H / 2;
                    const edgeX = a.x > p.x ? p.x + CHIP_W : p.x;
                    const step = i * 0.15;
                    const d = `M${a.x} ${a.y} V${midY} H${edgeX}`;
                    // 카드가 ±4px 떠도 선은 카드 좌/우 변의 같은 x 에 닿으므로 끝점 재계산이 필요 없다
                    const len = Math.abs(midY - a.y) + Math.abs(edgeX - a.x);
                    return (
                        <g key={c.label}>
                            <path
                                className={cls("hw-item", "hw-line")}
                                d={d}
                                pathLength={1} strokeDasharray="1" stroke="rgba(95,224,200,0.8)" strokeWidth="1.5"
                                style={css({ "--d": `${T_LINE + step}s` })}
                            />
                            {/* 같은 경로 위로 앵커 → 카드 방향으로 흐르는 빛 조각 (24px) */}
                            <path
                                className="hw-flow"
                                d={d}
                                stroke="#5fe0c8" strokeWidth="1.5" strokeLinecap="round"
                                strokeDasharray={`24px ${Math.ceil(len) + 24}px`}
                                style={css({ "--d": `${T_LINE + step}s`, "--len": `${len}px` })}
                            />
                        </g>
                    );
                })}
            </svg>
            {CHIPS.map((c, i) => {
                const a = mapPoint(c.anchor[0], c.anchor[1], W, H);
                const p = mapPoint(c.chip[0], c.chip[1], W, H);
                const step = i * 0.15;
                return (
                    <div key={c.label}>
                        {/* 앵커: 8px 점 + 18px 반투명 원 */}
                        <div
                            className={cls("absolute w-[18px] h-[18px]", "hw-item", "hw-anchor")}
                            style={css({ left: `${a.x - 9}px`, top: `${a.y - 9}px`, "--d": `${T_ANCHOR + step}s` })}
                        >
                            {/* 바깥 원: scale 대신 r(9→16)과 opacity(0.35→0)로 2.4s 주기 펄스 */}
                            <svg className="absolute left-0 top-0 overflow-visible" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                                <circle
                                    className={"hw-halo"}
                                    cx="9" cy="9" r="9" fill="#5fe0c8"
                                    style={css({ "--pd": `${T_ANCHOR + step + 0.25}s` })}
                                />
                            </svg>
                            <span className="absolute left-[5px] top-[5px] w-[8px] h-[8px] rounded-full bg-[#5fe0c8]" />
                        </div>
                        <div
                            className={cls(CARD, "w-[132px] h-[64px] rounded-[14px]", "hw-item", "hw-card")}
                            style={css({ left: `${p.x}px`, top: `${p.y}px`, "--d": `${T_CARD + step}s`, "--fp": FLOAT_PERIODS[i], "--fd": FLOAT_DELAYS[i] })}
                        >
                            <p className="absolute left-[14px] top-[10px] text-[12px] leading-[16px] text-[#b8c2cf]">{c.label}</p>
                            <p className="absolute left-[14px] top-[28px] text-[20px] leading-[26px] font-bold" style={{ color: c.color }}>{c.value}</p>
                        </div>
                    </div>
                );
            })}
        </>
    );
}

export default function HeroWidget({ slideId, active }: { slideId: number; active: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState({ W: 0, H: 0 });
    const [on, setOn] = useState(false);
    const [hidden, setHidden] = useState(false);

    // 탭이 숨겨지면 상시 모션 정지
    useEffect(() => {
        const onVis = () => setHidden(document.hidden);
        document.addEventListener("visibilitychange", onVis);
        return () => document.removeEventListener("visibilitychange", onVis);
    }, []);

    // 슬라이드 크기가 바뀌면 좌표를 다시 계산
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => {
            const { width, height } = e.contentRect;
            setSize({ W: width, H: height });
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    // 활성이 되면 모션 시작, 비활성이 되면 0.2s 페이드 아웃 뒤 처음 상태로
    useEffect(() => {
        let raf = 0;
        let timer = 0;
        if (active) raf = window.requestAnimationFrame(() => setOn(true));
        else timer = window.setTimeout(() => setOn(false), 200);
        return () => {
            window.cancelAnimationFrame(raf);
            window.clearTimeout(timer);
        };
    }, [active]);

    const { W, H } = size;
    const ready = W > 0 && H > 0;

    return (
        <div
            ref={ref}
            aria-hidden="true"
            className={cls(
                "absolute inset-0 z-[8] pointer-events-none max-[1023px]:hidden",
                "hw-root",
                on ? "hw-on" : "",
                hidden ? "hw-paused" : "",
                active ? "opacity-100" : "opacity-0"
            )}
        >
            {ready && slideId === 1 && (
                <ReportCard pos={{ right: "80px", bottom: "120px" }} delay={T_FIXED_CARD} />
            )}
            {ready && slideId === 2 && <Chips W={W} H={H} />}
            {ready && slideId === 3 && (
                <MapTag pos={{ right: "80px", bottom: "120px" }} delay={T_FIXED_CARD} />
            )}
        </div>
    );
}
