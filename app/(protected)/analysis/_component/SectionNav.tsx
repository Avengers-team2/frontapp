"use client";

import { useEffect, useState } from "react";
import { SECTIONS } from "./analysis.data";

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
            <div className="mb-2 flex items-center gap-3 border-b border-line pb-6">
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
                            aria-hidden
                            className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                                filled ? "bg-sub text-white" : "border-2 border-line-strong"
                            }`}
                        >
                            {filled && "✓"}
                        </span>
                        {label}
                        <span className="sr-only">{filled ? "입력됨" : "미입력"}</span>
                    </button>
                );
            })}
        </nav>
    );
}
