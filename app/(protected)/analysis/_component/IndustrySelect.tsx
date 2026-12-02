"use client";

import { useState } from "react";
import { INDUSTRY_GROUPS } from "./analysis.data";

type IndustryValue = { code: string; name: string };
type IndustrySelectProps = {
    value: IndustryValue;
    invalid?: boolean;
    onChange: (v: IndustryValue) => void;
};

<<<<<<< HEAD
// 업종 소분류 63개를 11개 묶음으로 보여 준다. 묶음을 누르면 펼쳐지고, 어느 상권이든 모두 고를 수 있다.
export default function IndustrySelect({ value, invalid, onChange }: IndustrySelectProps) {
    const selectedGroup = INDUSTRY_GROUPS.findIndex((g) => g.items.some((i) => i.code === value.code));
    const [openIndex, setOpenIndex] = useState<number | null>(selectedGroup >= 0 ? selectedGroup : null);

    return (
        <div>
            <div className={`overflow-hidden rounded-xl border transition-colors ${invalid ? "border-danger" : "border-line"}`}>
                {INDUSTRY_GROUPS.map((group, gi) => {
                    const open = openIndex === gi;
                    const picked = group.items.find((i) => i.code === value.code);
                    return (
                        <div key={group.name} className={gi > 0 ? "border-t border-line" : ""}>
                            <button
                                type="button"
                                aria-expanded={open}
                                onClick={() => setOpenIndex(open ? null : gi)}
                                className="flex w-full items-center justify-between gap-3 px-6 py-3.5 text-left"
                            >
                                <span className="text-[15px] font-semibold text-ink-800">
                                    {group.name}
                                    {picked && <span className="ml-2 text-[13px] font-medium text-sub-700">{picked.name}</span>}
                                </span>
                                <span aria-hidden className="text-ink-400">{open ? "−" : "+"}</span>
                            </button>
                            {open && (
                                <ul className="grid grid-cols-2 gap-2 px-6 pb-4 sm:grid-cols-3">
                                    {group.items.map((item) => {
                                        const selected = value.code === item.code;
                                        return (
                                            <li key={item.code}>
                                                <button
                                                    type="button"
                                                    aria-pressed={selected}
                                                    onClick={() => onChange(selected ? { code: "", name: "" } : { code: item.code, name: item.name })}
                                                    className={`flex w-full items-center rounded-lg border px-3 py-2 text-left text-[15px] transition-colors ${
                                                        selected
                                                            ? "border-main bg-main font-semibold text-white"
                                                            : `${invalid ? "border-danger" : "border-line hover:border-main/40"} bg-white text-ink-600`
                                                    }`}
                                                >
                                                    <span className="min-w-0 truncate">{item.name}</span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    );
                })}
=======
export default function IndustrySelect({ value, invalid, onChange, statusOf }: IndustrySelectProps) {
    const larges = Object.keys(INDUSTRIES);
    const mids = value.large ? Object.keys(INDUSTRIES[value.large]) : [];
    const smalls = value.large && value.mid ? INDUSTRIES[value.large][value.mid] : [];

    const columns = [
        { title: "대분류", items: larges, selected: value.large, hasNext: true,
          pick: (v: string) => onChange({ large: v, mid: "", small: "" }) },
        { title: "중분류", items: mids, selected: value.mid, hasNext: true,
          pick: (v: string) => onChange({ ...value, mid: v, small: "" }) },
        { title: "소분류", items: smalls, selected: value.small, hasNext: false,
          pick: (v: string) => onChange({ ...value, small: v }) },
    ];

    const selectedStatus = value.small ? statusOf?.(value.large, value.mid, value.small) : undefined;

    return (
        <div>
            <div className={`grid grid-cols-3 overflow-hidden rounded-xl border transition-colors ${invalid ? "border-danger" : "border-line"}`}>
                {columns.map((col, i) => (
                    <div key={col.title} className={`min-h-[260px] ${i > 0 ? "border-l border-line" : ""}`}>
                        <p className="border-b border-line px-6 py-4 text-[14px] font-semibold text-ink-700">{col.title}</p>
                        <ul className="py-2">
                            {col.items.map((item) => {
                                const selected = col.selected === item;
                                return (
                                    <li key={item}>
                                        <button
                                            type="button"
                                            onClick={() => col.pick(item)}
                                            className={`flex w-full items-center justify-between gap-2 border-l-2 px-6 py-2.5 text-left text-[15px] ${
                                                selected
                                                    ? col.hasNext
                                                        ? "border-main bg-surface font-semibold text-ink-900"
                                                        : "border-sub bg-sub-50 font-semibold text-ink-900"
                                                    : "border-transparent text-ink-500 hover:bg-surface-light"
                                            }`}
                                        >
                                            <span className="min-w-0 truncate">{item}</span>
                                            <span className="flex shrink-0 items-center gap-1.5">
                                                {selected && <span className={col.hasNext ? "text-ink-500" : "text-sub-700"}>{col.hasNext ? "›" : "✓"}</span>}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
>>>>>>> ee0ee81e66f836ea8c2b64dbd22e58b1981ef204
            </div>

            <div className="mt-4 flex items-center justify-between text-[14px]">
                <p className="text-ink-400">
                    선택한 업종 <b className="ml-2 text-sub-700">{value.code ? `${value.name} (${value.code})` : "-"}</b>
                </p>
                {value.code && (
                    <button type="button" onClick={() => onChange({ code: "", name: "" })} className="font-semibold text-ink-800 underline">
                        다시 고르기
                    </button>
                )}
            </div>
        </div>
    );
}