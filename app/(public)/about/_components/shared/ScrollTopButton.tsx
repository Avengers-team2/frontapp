"use client"

import { useEffect, useState } from "react";

const SHOW_AFTER = 600; // 이만큼(px) 내리면 버튼 등장

export default function ScrollTopButton() {
    const [visible, setVisible] = useState(false);
    const [progress, setProgress] = useState(0); // 0 ~ 1 (페이지를 읽은 정도)

    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            setVisible(y > SHOW_AFTER);
            setProgress(max > 0 ? Math.min(y / max, 1) : 0);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const goTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

    return (
        <button
            type="button"
            onClick={goTop}
            aria-label="맨 위로 이동"
            className={`group fixed right-[32px] bottom-[32px] z-[90] w-[56px] h-[56px] rounded-full cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-[16px] pointer-events-none"
            }`}
            style={{ background: `conic-gradient(#5ef0dc ${progress * 360}deg, rgba(19,40,74,0.15) 0)` }}
        >
            {/* 안쪽 원 */}
            <span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-[#13284a] shadow-[0_10px_24px_rgba(11,27,51,0.3)] transition-colors duration-300 group-hover:bg-[#1d5466]">
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="transition-transform duration-300 group-hover:-translate-y-[3px]"
                    aria-hidden="true"
                >
                    <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
            </span>
        </button>
    );
}