"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// 대상 목록 (기존 aboutData의 문구·아이콘 경로로 바꿔 주세요)
const TARGETS = [
    { label: "첫 가게 자리를 찾는 예비 창업자", icon: "/assets/icons/about_icon1.svg" },
    { label: "사업계획서를 점검받고 싶은 분", icon: "/assets/icons/about_icon3.svg" },
    { label: "받을 수 있는 지원사업이 궁금한 분", icon: "/assets/icons/about_icon4.svg" },
    { label: "우리 동네 상권이 궁금한 분", icon: "/assets/icons/about_icon2.svg" },
    { label: "창업 정보를 나누고 싶은 분", icon: "/assets/icons/about_icon1.svg" },
];

const HEADER_H = 80; // 헤더 높이
const STEP_PX = 600; // 항목 하나를 넘기는 데 필요한 스크롤 거리
const END_HOLD = 400; // 마지막 항목에서 머무는 여분 스크롤 거리 (px)
const ITEM_H = 80; // 목록 한 줄 높이

export default function AboutTarget() {
    const sectionRef = useRef<HTMLElement>(null);
    const [active, setActive] = useState(0);
    const count = TARGETS.length;

    useEffect(() => {
        let raf = 0;

        const update = () => {
            raf = 0;
            const el = sectionRef.current;
            if (!el) return;
            // 섹션이 헤더 아래에 고정된 뒤 얼마나 스크롤했는지
            const scrolled = HEADER_H - el.getBoundingClientRect().top;
            const next = Math.min(count - 1, Math.max(0, Math.floor(scrolled / STEP_PX)));
            setActive(next);
        };

        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };

        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            cancelAnimationFrame(raf);
        };
    }, [count]);

    return (
        <section
            ref={sectionRef}
            className="relative bg-white"
            // 고정 화면 높이 + 항목 수만큼의 스크롤 거리 + 마지막 항목 여분 구간
            style={{ height: `calc(100vh - ${HEADER_H}px + ${STEP_PX * count + END_HOLD}px)` }}
        >
            <div className="sticky top-[80px] h-[calc(100vh-80px)] flex flex-col items-center justify-start pt-[120px] px-[24px]">
                <h2 className="text-[56px] leading-[72px] font-bold text-[#111] text-center">
                    이런 분들이{" "}
                    <span className="bg-linear-to-r from-[#1d3f8f] to-[#3f8fe8] bg-clip-text text-transparent">
                        StartFit
                    </span>
                    을 써요
                </h2>
                <p className="mt-[24px] text-[30px] leading-[40px] text-[#5b6b85] text-center">
                    창업 준비의 고민, StartFit이 줄여드립니다.
                </p>

                {/* 대상 목록: 활성 항목이 맨 위, 다음 항목들은 아래로 옅어짐 */}
                <div
                    className="relative mt-[88px] w-full max-w-[900px] overflow-hidden"
                    style={{ height: ITEM_H * 3 }}
                >
                    <ul
                        className="absolute inset-x-0 top-0 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                        style={{ transform: `translateY(${-active * ITEM_H}px)` }}
                    >
                        {TARGETS.map((t, i) => {
                            const diff = i - active;
                            const isActive = diff === 0;
                            const opacity = diff < 0 ? 0 : diff === 0 ? 1 : diff === 1 ? 0.3 : diff === 2 ? 0.12 : 0;

                            return (
                                <li
                                    key={t.label}
                                    className="flex items-center justify-center gap-[24px] transition-[opacity,filter,color] duration-[700ms] motion-reduce:transition-none"
                                    style={{
                                        height: ITEM_H,
                                        opacity,
                                        filter: diff >= 2 ? "blur(6px)" : "none",
                                    }}
                                >
                                    <span
                                        className={`text-[38px] leading-[48px] font-bold transition-colors duration-[700ms] ${
                                            isActive ? "text-[#13284a]" : "text-[#9aa3af]"
                                        }`}
                                    >
                                        {t.label}
                                    </span>
                                    {isActive && (
                                        <Image
                                            src={t.icon}
                                            alt=""
                                            width={68}
                                            height={68}
                                            className="animate-in fade-in duration-500"
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>

                {/* 진행 표시: 5개 중 몇 번째인지 */}
                <div className="mt-[24px] flex items-center gap-[8px]" aria-hidden>
                    {TARGETS.map((t, i) => (
                        <span
                            key={t.label}
                            className={`h-[6px] rounded-full transition-all duration-[500ms] ${
                                i === active ? "w-[32px] bg-[#13284a]" : i < active ? "w-[6px] bg-[#13284a]/40" : "w-[6px] bg-[#d5dae2]"
                            }`}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}