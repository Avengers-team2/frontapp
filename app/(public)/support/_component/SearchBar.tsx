"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BusinessStage, SearchScope } from "@/api/support/support.api";

type Option<T extends string> = { value: T; label: string };

const SCOPES: Option<SearchScope>[] = [
    { value: "title", label: "공고명" },
    { value: "organization", label: "기관명" },
];

const STAGES: Option<BusinessStage>[] = [
    { value: "preparing", label: "예비창업자" },
    { value: "operating", label: "창업자" },
];

type FilterMenuProps = {
    scopes: SearchScope[];
    stages: BusinessStage[];
    onScopesChange: (scopes: SearchScope[]) => void;
    onStagesChange: (stages: BusinessStage[]) => void;
};

function FilterMenu({ scopes, stages, onScopesChange, onStagesChange }: FilterMenuProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const count = scopes.length + stages.length;

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, [open]);

    const groups = [
        {
            label: "검색 범위",
            items: SCOPES.map((o) => ({
                ...o,
                checked: scopes.includes(o.value),
                toggle: () => onScopesChange(scopes.includes(o.value) ? scopes.filter((v) => v !== o.value) : [...scopes, o.value]),
            })),
        },
        {
            label: "지원 대상",
            items: STAGES.map((o) => ({
                ...o,
                checked: stages.includes(o.value),
                toggle: () => onStagesChange(stages.includes(o.value) ? stages.filter((v) => v !== o.value) : [...stages, o.value]),
            })),
        },
    ];

    const itemClass = (checked: boolean) =>
        `flex w-full items-center justify-between gap-4 px-5 py-2.5 text-left text-[16px] hover:bg-surface-light ${
            checked ? "font-semibold text-ink-900" : "text-ink-500"
        }`;

    return (
        <div ref={ref} className="relative shrink-0">
            <button
                type="button"
                aria-label="검색 조건"
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className={`flex h-15 w-40 items-center justify-between rounded-full border-[1.5px] bg-white pl-6 pr-5 text-[17px] text-ink-700 ${
                    open ? "border-sub" : "border-[#CFE9E4]"
                }`}
            >
                {count ? `${count}개 선택` : "전체"}
                <ChevronDown aria-hidden className={`size-5 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
                <div className="absolute left-0 top-full z-20 mt-2 min-w-44 overflow-hidden rounded-2xl border border-line bg-white py-2 shadow-[0px_12px_28px_0px_rgba(11,27,51,0.12)]">
                    <button
                        type="button"
                        onClick={() => {
                            onScopesChange([]);
                            onStagesChange([]);
                        }}
                        className={itemClass(count === 0)}
                    >
                        전체
                        {count === 0 && <Check aria-hidden className="size-4 text-sub-700" strokeWidth={3} />}
                    </button>
                    {groups.map((group) => (
                        <div key={group.label} className="mt-1 border-t border-line pt-1">
                            <p className="px-5 pb-1 pt-2 text-[15px] font-bold text-ink-700">{group.label}</p>
                            {group.items.map((item) => (
                                <button
                                    key={item.value}
                                    type="button"
                                    role="menuitemcheckbox"
                                    aria-checked={item.checked}
                                    onClick={item.toggle}
                                    className={itemClass(item.checked)}
                                >
                                    {item.label}
                                    {item.checked && <Check aria-hidden className="size-4 text-sub-700" strokeWidth={3} />}
                                </button>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

type SearchBarProps = {
    scopes: SearchScope[];
    stages: BusinessStage[];
    onScopesChange: (scopes: SearchScope[]) => void;
    onStagesChange: (stages: BusinessStage[]) => void;
    onSearch: (keyword: string) => void;
};

export default function SearchBar({ scopes, stages, onScopesChange, onStagesChange, onSearch }: SearchBarProps) {
    const [keyword, setKeyword] = useState("");

    const chips = [
        ...SCOPES.filter((o) => scopes.includes(o.value)).map((o) => ({
            key: o.value,
            label: o.label,
            remove: () => onScopesChange(scopes.filter((v) => v !== o.value)),
        })),
        ...STAGES.filter((o) => stages.includes(o.value)).map((o) => ({
            key: o.value,
            label: o.label,
            remove: () => onStagesChange(stages.filter((v) => v !== o.value)),
        })),
    ];

    return (
        <div className="w-full max-w-240">
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    onSearch(keyword.trim());
                }}
                className="flex items-center gap-4"
            >
                <FilterMenu scopes={scopes} stages={stages} onScopesChange={onScopesChange} onStagesChange={onStagesChange} />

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

            {chips.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2 pl-44">
                    {chips.map((chip) => (
                        <li key={chip.key}>
                            <button
                                type="button"
                                aria-label={`${chip.label} 조건 지우기`}
                                onClick={chip.remove}
                                className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-white px-3 text-[14px] text-ink-500 hover:border-sub hover:text-ink-700"
                            >
                                <X aria-hidden className="size-3.5" />
                                {chip.label}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
