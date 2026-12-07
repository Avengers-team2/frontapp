"use client"

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const ERROR_ID = "hero-search-error";

export default function HeroSearch() {
    const [address, setAddress] = useState("");
    const [showError, setShowError] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    // 체크 시작 → 분석(조건 입력) 페이지로 주소 전달
    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const trimmed = address.trim();
        if (!trimmed) {
            setShowError(true);
            inputRef.current?.focus();
            return;
        }
        router.push(`/analysis?address=${encodeURIComponent(trimmed)}`);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAddress(e.target.value);
        if (e.target.value.length > 0) setShowError(false);
    };

    return (
        <div className="relative w-[560px]">
            <style>{`
                @keyframes hero-tip-in {
                    from { opacity: 0; transform: translateY(-4px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .hero-tip { animation: hero-tip-in 200ms ease-out; }
                @media (prefers-reduced-motion: reduce) { .hero-tip { animation: none; } }
            `}</style>
            <form
                onSubmit={handleSubmit}
                className={`flex items-center w-[560px] h-[64px] pl-[21px] pr-[9px] rounded-[14px] bg-black/35 border-[1px] ${
                    showError ? "border-[#ff8a6b]" : "border-white/14"
                } backdrop-blur-[12px]`}
            >
                <input
                    ref={inputRef}
                    type="text"
                    value={address}
                    onChange={handleChange}
                    placeholder="계약하려는 주소나 동네를 입력하세요"
                    aria-invalid={showError}
                    aria-describedby={showError ? ERROR_ID : undefined}
                    className="flex-1 bg-transparent text-[16px] text-white placeholder:text-white outline-none"
                />
                <button
                    type="submit"
                    className="w-[113px] h-[50px] rounded-[12px] bg-[#ffc875] font-bold text-[16px] text-[#1a1206] cursor-pointer transition-colors duration-300 hover:bg-[#ffb547] active:scale-[0.97]"
                >
                    체크 시작
                </button>
            </form>
            {showError && (
                <div
                    id={ERROR_ID}
                    role="alert"
                    className="hero-tip absolute top-[calc(100%+12px)] left-[12px] inline-flex items-center gap-[8px] h-[40px] px-[14px] rounded-[12px] bg-white text-[14px] leading-[20px] font-semibold text-[#13284a] shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
                >
                    <span
                        aria-hidden="true"
                        className="absolute -top-[5px] left-[22px] w-[10px] h-[10px] rotate-45 bg-white"
                    />
                    <span
                        aria-hidden="true"
                        className="relative flex items-center justify-center w-[18px] h-[18px] rounded-full bg-[#ff8a6b] text-[12px] leading-[18px] font-bold text-white"
                    >
                        !
                    </span>
                    <span className="relative">계약하려는 주소나 동네를 먼저 입력해 주세요.</span>
                </div>
            )}
        </div>
    );
}
