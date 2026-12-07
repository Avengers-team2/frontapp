"use client";

import { useEffect, useState } from "react";
import { SECTIONS } from "./analysis.data";
import "@/keyframes/form-motion.keyframe.css";
import "@/keyframes/analysis-result.keyframe.css";

type SectionNavProps = {
    index: number;
    done: number;
    total: number;
    missingSections: string[];
};

export default function SectionNav({ index, done, total, missingSections }: SectionNavProps) {
    const complete = done === total;
    const [activeId, setActiveId] = useState<string>(SECTIONS[0].id);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActiveId(entry.target.id);
                });
            },
            { rootMargin: "-30% 0px -65% 0px" },
        );
        SECTIONS.forEach(({ id }) => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, []);

    const handleClick = (id: string) => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    };

    return (
        <nav className="flex w-[300px] shrink-0 flex-col gap-[22px]">
            <div className="mb-4 flex items-center gap-3">
                <span className="text-[22px] font-bold text-ink-900">분석 {index + 1}</span>
                <span
                    className={`rounded-full px-3 py-1 text-[14px] font-medium ${
                        complete ? "bg-main text-white" : "bg-line-light text-ink-600"
                    }`}
                >
                    {complete ? "입력 완료" : `작성 중 ${done}/${total}`}
                </span>
            </div>
            {SECTIONS.map(({ id, label }) => {
                const filled = !missingSections.includes(id);
                return (
                    <button
                        key={id}
                        type="button"
                        onClick={() => handleClick(id)}
                        className={`flex items-center gap-3 text-left leading-[30px] transition-all ${
                            activeId === id
                                ? "text-[28px] font-bold text-sub"
                                : "text-[19px] font-semibold text-ink-800 hover:text-ink-900"
                        }`}
                    >
                        <span
                            key={filled ? "filled" : "empty"}
                            aria-hidden
                            className={`flex size-5 shrink-0 items-center justify-center rounded-full ${
                                filled
                                    ? "bg-sub text-white animate-[check-pop_0.4s_ease-out] motion-reduce:animate-none"
                                    : "border-2 border-line-strong"
                            }`}
                        >
                            {filled && (
                                <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path
                                        d="M2.5 6.2 5 8.5 9.5 3.5"
                                        pathLength={1}
                                        strokeDasharray={1}
                                        className="animate-[check-draw_0.3s_0.15s_ease-out_both] motion-reduce:animate-none"
                                    />
                                </svg>
                            )}
                        </span>
                        {label}
                        <span className="sr-only">{filled ? "입력됨" : "미입력"}</span>
                    </button>
                );
            })}
        </nav>
    );
}
