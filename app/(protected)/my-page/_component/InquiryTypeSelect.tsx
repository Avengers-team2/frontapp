"use client"

import { INQUIRY_TYPES, InquiryType, InquiryTypeLabel } from "@/types/inquiry/inquiry.type";
import { ChevronDown } from "lucide-react";
import { KeyboardEvent, useEffect, useRef, useState } from "react";

interface InquiryTypeSelectProps {
    value: InquiryType;
    onChange: (value: InquiryType) => void;
}

// 문의 유형 선택 (피그마 select · 문의 유형 / dropdown · options)
// 열면 테두리가 민트색, 화살표가 위로, 아래에 옵션 목록 (선택된 항목은 연한 민트 배경 + 진한 민트 글씨)
export default function InquiryTypeSelect({value, onChange}: InquiryTypeSelectProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    // 바깥을 누르면 닫기
    useEffect(() => {
        if (!open) return;
        const handleClick = (e: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    const select = (next: InquiryType) => {
        onChange(next);
        setOpen(false);
    }

    // Esc 닫기, 위·아래 화살표로 바로 바꾸기
    const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
        if (e.key === "Escape") return setOpen(false);
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const index = INQUIRY_TYPES.findIndex((item) => item.value === value);
        const nextIndex = e.key === "ArrowDown"
            ? Math.min(index + 1, INQUIRY_TYPES.length - 1)
            : Math.max(index - 1, 0);
        onChange(INQUIRY_TYPES[nextIndex].value);
    }

    return (
        <div ref={rootRef} className="relative w-130">
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                onKeyDown={handleKeyDown}
                className={`flex h-14.5 w-full items-center justify-between rounded-xl border-[1.2px] bg-white px-5.25 text-[22px] text-ink-900 ${
                    open ? "border-sub" : "border-line-strong"
                }`}
            >
                {InquiryTypeLabel[value]}
                <ChevronDown className={`size-5 text-ink-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <ul
                    role="listbox"
                    className="absolute left-0 top-full z-20 w-full overflow-hidden rounded-xl border border-[#E3E8EF] bg-white py-2 shadow-[0px_8px_24px_0px_rgba(0,0,0,0.08)]"
                >
                    {INQUIRY_TYPES.map((item) => {
                        const selected = item.value === value;
                        return (
                            <li key={item.value} role="option" aria-selected={selected}>
                                <button
                                    type="button"
                                    onClick={() => select(item.value)}
                                    className={`flex h-13.5 w-full items-center px-5 text-left text-xl ${
                                        selected ? "bg-sub-50 font-semibold text-sub-700" : "text-ink-900 hover:bg-[#F6F7F9]"
                                    }`}
                                >
                                    {item.label}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
