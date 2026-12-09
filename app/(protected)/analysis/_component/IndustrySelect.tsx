"use client";

import { useState, type WheelEvent } from "react";
import { INDUSTRY_TREE } from "./analysis.data";

type IndustryValue = { code: string; name: string };

const keepWheelInList = (e: WheelEvent<HTMLUListElement>) => {
    const el = e.currentTarget;
    const canScroll = e.deltaY > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
    if (canScroll) e.stopPropagation();
};

type IndustrySelectProps = {
    value: IndustryValue;
    invalid?: boolean;
    onChange: (v: IndustryValue) => void;
};

// 예전 3단 열 모양: 대분류 | 중분류 | 소분류. 소분류를 고르면 그 이름에 맞는 코드를 보낸다. 상권과 상관없이 모두 고를 수 있다.
export default function IndustrySelect({ value, invalid, onChange }: IndustrySelectProps) {
    // 처음 열 때 이미 고른 업종이 있으면 그 위치를 열어 둔다
    const findPath = (code: string, name: string): [string, string] => {
        let fallback: [string, string] = ["", ""];
        for (const [large, mids] of Object.entries(INDUSTRY_TREE)) {
            for (const [mid, leaves] of Object.entries(mids)) {
                if (leaves[name] === code) return [large, mid];
                if (!fallback[0] && Object.values(leaves).includes(code)) fallback = [large, mid];
            }
        }
        return fallback;
    };
    const [initLarge, initMid] = value.code ? findPath(value.code, value.name) : ["", ""];
    const [large, setLarge] = useState(initLarge);
    const [mid, setMid] = useState(initMid);
    const [syncedCode, setSyncedCode] = useState(value.code);
    if (value.code !== syncedCode) {
        setSyncedCode(value.code);
        if (value.code && INDUSTRY_TREE[large]?.[mid]?.[value.name] !== value.code) {
            const [nextLarge, nextMid] = findPath(value.code, value.name);
            setLarge(nextLarge);
            setMid(nextMid);
        }
    }

    const mids = large ? Object.keys(INDUSTRY_TREE[large]) : [];
    const leaves = large && mid ? INDUSTRY_TREE[large][mid] : {};

    const columns = [
        {
            title: "대분류",
            items: Object.keys(INDUSTRY_TREE),
            selected: large,
            hasNext: true,
            pick: (v: string) => {
                setLarge(v);
                setMid("");
                onChange({ code: "", name: "" });
            },
        },
        {
            title: "중분류",
            items: mids,
            selected: mid,
            hasNext: true,
            pick: (v: string) => {
                setMid(v);
                onChange({ code: "", name: "" });
            },
        },
        {
            title: "소분류",
            items: Object.keys(leaves),
            selected: value.name,
            hasNext: false,
            pick: (v: string) => onChange({ code: leaves[v], name: v }),
        },
    ];

    return (
        <div>
            <div className={`grid grid-cols-3 overflow-hidden rounded-xl border transition-colors ${invalid ? "border-danger" : "border-line"}`}>
                {columns.map((col, i) => (
                    <div key={col.title} className={`min-h-[260px] ${i > 0 ? "border-l border-line" : ""}`}>
                        <p className="border-b border-line px-6 py-4 text-[16px] font-semibold text-ink-700">{col.title}</p>
                        <ul onWheel={keepWheelInList} className="max-h-[440px] overflow-y-auto pb-2 [scrollbar-width:thin]">
                            {col.items.map((item) => {
                                const selected = col.selected === item;
                                return (
                                    <li key={item}>
                                        <button
                                            type="button"
                                            onClick={() => col.pick(item)}
                                            className={`flex w-full items-center justify-between gap-2 border-l-2 px-6 py-2.5 text-left text-[17px] ${
                                                selected
                                                    ? col.hasNext
                                                        ? "border-main bg-surface font-semibold text-ink-900"
                                                        : "border-sub bg-sub-50 font-semibold text-ink-900"
                                                    : "border-transparent text-ink-500 hover:bg-surface-light"
                                            }`}
                                        >
                                            <span className="min-w-0 truncate">{item}</span>
                                            {selected && <span className={col.hasNext ? "text-ink-500" : "text-sub-700"}>{col.hasNext ? "›" : "✓"}</span>}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </div>

            <div className="mt-4 flex items-center justify-between text-[16px]">
                <p className="text-ink-400">
                    선택한 업종 <b className="ml-2 text-sub-700">{value.code ? [large, mid, value.name].join(" › ") : "-"}</b>
                </p>
                {value.code && (
                    <button type="button" onClick={() => { setLarge(""); setMid(""); onChange({ code: "", name: "" }); }} className="font-semibold text-ink-800 underline">
                        다시 고르기
                    </button>
                )}
            </div>
        </div>
    );
}
