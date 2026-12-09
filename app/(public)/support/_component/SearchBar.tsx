"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useState } from "react";
import type { SearchFilter } from "@/api/support/support.api";

const FILTER_GROUPS: { label: string; options: { value: SearchFilter; label: string }[] }[] = [
    {
        label: "검색 범위",
        options: [
            { value: "title", label: "공고명" },
            { value: "organization", label: "기관명" },
        ],
    },
    {
        label: "지원 대상",
        options: [
            { value: "preparing", label: "예비창업자" },
            { value: "operating", label: "창업자" },
        ],
    },
];

type SearchBarProps = {
    filter: SearchFilter;
    onFilterChange: (filter: SearchFilter) => void;
    onSearch: (keyword: string) => void;
};

export default function SearchBar({ filter, onFilterChange, onSearch }: SearchBarProps) {
    const [keyword, setKeyword] = useState("");

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                onSearch(keyword.trim());
            }}
            className="flex w-full max-w-240 items-center gap-4"
        >
            <div className="relative shrink-0">
                <select
                    value={filter}
                    onChange={(e) => onFilterChange(e.target.value as SearchFilter)}
                    aria-label="검색 조건"
                    className="h-15 w-40 appearance-none rounded-full border-[1.5px] border-[#CFE9E4] bg-white pl-6 pr-10 text-[17px] text-ink-700 focus:border-sub focus:outline-none"
                >
                    <option value="all">전체</option>
                    {FILTER_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                            {group.options.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </optgroup>
                    ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-5 top-1/2 size-5 -translate-y-1/2 text-ink-700" />
            </div>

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
