"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useState } from "react";
import type { BusinessStage } from "@/api/support/support.api";

const STAGES: { value: BusinessStage; label: string }[] = [
    { value: "all", label: "전체 대상" },
    { value: "preparing", label: "예비창업자" },
    { value: "operating", label: "창업자" },
];

type DropdownProps<T extends string> = {
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    label: string;
    width: string;
};

function Dropdown<T extends string>({ value, options, onChange, label, width }: DropdownProps<T>) {
    return (
        <div className="relative shrink-0">
            <select
                value={value}
                onChange={(e) => onChange(e.target.value as T)}
                aria-label={label}
                className={`h-15 ${width} appearance-none rounded-full border-[1.5px] border-[#CFE9E4] bg-white pl-6 pr-10 text-[17px] text-ink-700 focus:border-sub focus:outline-none`}
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-5 top-1/2 size-5 -translate-y-1/2 text-ink-700" />
        </div>
    );
}

type SearchBarProps = {
    stage: BusinessStage;
    onStageChange: (stage: BusinessStage) => void;
    onSearch: (keyword: string) => void;
};

export default function SearchBar({ stage, onStageChange, onSearch }: SearchBarProps) {
    const [keyword, setKeyword] = useState("");

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                onSearch(keyword.trim());
            }}
            className="flex w-full max-w-240 items-center gap-4"
        >
            <Dropdown value={stage} options={STAGES} onChange={onStageChange} label="지원 대상" width="w-40" />

            <div className="flex h-15 flex-1 items-center rounded-full border-[1.5px] border-[#CFE9E4] bg-white pl-7 pr-2 shadow-[0px_4px_14px_0px_rgba(43,179,163,0.08)] focus-within:border-sub">
                <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="지원사업명이나 키워드로 검색"
                    className="min-w-0 flex-1 bg-transparent text-[17px] text-ink-900 placeholder:text-[#9AA4B2] focus:outline-none"
                />
                {keyword && (
                    <button
                        type="button"
                        aria-label="검색어 지우기"
                        onClick={() => {
                            setKeyword("");
                            onSearch("");
                        }}
                        className="mr-2 flex size-9 shrink-0 items-center justify-center rounded-full text-ink-400 hover:bg-line-light hover:text-ink-700"
                    >
                        <X aria-hidden className="size-5" />
                    </button>
                )}
                <button type="submit" className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-main-dark px-6 text-[17px] font-bold text-white">
                    <Search className="size-4" strokeWidth={3} />
                    검색
                </button>
            </div>
        </form>
    );
}
