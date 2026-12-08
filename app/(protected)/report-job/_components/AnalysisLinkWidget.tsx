"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatSavedDate, type SavedAnalysis } from "../_lib/analysisLink";

type Props = {
    enabled: boolean;
    onToggle: (v: boolean) => void;
    analyses: SavedAnalysis[];
    loading: boolean;
    selectedId: number | null;
    onSelect: (id: number) => void;
    notSaved?: boolean; // ?analysis=id가 저장 목록에 없는 경우
    onDelete?: (a: SavedAnalysis) => void; // 저장 목록에서 빼기 (없으면 아이콘을 숨김)
};

const EMPTY_TEXT = "저장한 상권 분석이 없어요. 상권 분석 후 결과를 저장해 주세요.";

export default function AnalysisLinkWidget({ enabled, onToggle, analyses, loading, selectedId, onSelect, notSaved = false, onDelete }: Props) {
    const selected = analyses.find((a) => a.id === selectedId) ?? null;
    const [query, setQuery] = useState("");
    const listRef = useRef<HTMLDivElement>(null);

    // 검색어: 제목·지역·업종 부분 일치 (대소문자·공백 무시)
    const norm = (v: string) => v.toLowerCase().replace(/\s+/g, "");
    const q = norm(query);
    const filtered = q ? analyses.filter((a) => [a.title, a.region, a.industryName].some((v) => norm(v).includes(q))) : analyses;

    // 선택된 행이 리스트 안에서 보이도록 스크롤
    useEffect(() => {
        listRef.current?.querySelector('[aria-checked="true"]')?.scrollIntoView({ block: "nearest" });
    }, [loading, selectedId]);

    // 위/아래 화살표로 이전/다음 행 선택
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const idx = filtered.findIndex((a) => a.id === selectedId);
        const next = filtered[e.key === "ArrowDown" ? Math.min(idx + 1, filtered.length - 1) : Math.max(idx - 1, 0)];
        if (!next) return;
        onSelect(next.id);
        listRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[filtered.indexOf(next)]?.focus();
    };
    const off = enabled ? "" : "pointer-events-none opacity-40";

    return (
        <section className="rounded-[20px] border border-[#e3e8ef] bg-white px-[28px] pt-[28px] pb-[24px] shadow-[0_4px_14px_rgba(11,27,51,0.04)]">
            {/* 헤더 */}
            <div className="flex items-start justify-between gap-[16px]">
                <div className="flex items-start gap-[16px]">
                    <span className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] bg-linear-to-b from-[#5ef0dc] to-[#1fae9a]">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                            <path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" fill="white" />
                            <circle cx="12" cy="10" r="2.6" fill="#1fae9a" />
                        </svg>
                    </span>
                    <div>
                        <div className="flex items-center gap-[10px]">
                            <h2 className="text-[20px] leading-[30px] font-bold text-[#111]">상권 분석 결과 연결하기</h2>
                            <span className="rounded-full bg-[#eef1f5] px-[10px] py-[2px] text-[12px] leading-[18px] text-[#5b6b85]">
                                선택
                            </span>
                        </div>
                        <p className="mt-[2px] text-[15px] leading-[23px] text-[#6b7684]">
                            연결하면 기획서의 매출 · 임대료 · 경쟁 가정을 저장한 상권 분석 결과와 대조해서 검토해요.
                        </p>
                    </div>
                </div>

                {/* 토글 */}
                <label className="flex shrink-0 items-center gap-[10px] pt-[8px] cursor-pointer select-none">
                    <span className={`text-[14px] font-bold ${enabled ? "text-[#0b7468]" : "text-[#8a94a6]"}`}>
                        {enabled ? "연결" : "연결 안 함"}
                    </span>
                    <input
                        type="checkbox"
                        role="switch"
                        className="peer sr-only"
                        checked={enabled}
                        onChange={(e) => onToggle(e.target.checked)}
                    />
                    <span
                        className={`relative h-[32px] w-[56px] rounded-full transition-colors peer-focus-visible:ring-[2px] peer-focus-visible:ring-[#2bb5a0] peer-focus-visible:ring-offset-[2px] ${
                            enabled ? "bg-[#2bb5a0]" : "bg-[#d5dae2]"
                        }`}
                    >
                        <span
                            className={`absolute top-[4px] h-[24px] w-[24px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-[left] duration-200 motion-reduce:transition-none ${
                                enabled ? "left-[28px]" : "left-[4px]"
                            }`}
                        />
                    </span>
                </label>
            </div>

            <hr className="mt-[23px] border-[#eef1f5]" />

            {/* 검색 + 새 분석 */}
            <div className={`mt-[23px] flex gap-[12px] transition-opacity motion-reduce:transition-none ${off}`} aria-disabled={!enabled}>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    tabIndex={enabled ? 0 : -1}
                    placeholder="지역 또는 업종으로 찾기"
                    aria-label="상권 분석 검색"
                    className="h-[40px] flex-1 rounded-[10px] border border-[#e3e8ef] px-[14px] text-[14px] outline-none focus:border-[#2bb5a0]"
                />
                <Link
                    href="/analysis?from=report-job"
                    // 입력 → 결과 이동 중에는 주소가 이어지지 않아서 탭 저장소로 대신 넘긴다 (결과 화면 안내용)
                    onClick={() => {
                        try { sessionStorage.setItem("reportLinkFrom", "1"); } catch { /* 안내만 생략 */ }
                    }}
                    tabIndex={enabled ? 0 : -1}
                    className="flex h-[40px] shrink-0 items-center rounded-[10px] border border-dashed border-[#c9d1dc] bg-[#f7f9fb] px-[14px] text-[14px] font-bold text-[#111] transition-colors hover:bg-[#eef3f8] motion-reduce:transition-none"
                >
                    + 새 상권 분석
                </Link>
            </div>

            {/* 분석 선택 리스트 */}
            <div
                ref={listRef}
                role="radiogroup"
                aria-label="연결할 상권 분석"
                aria-disabled={!enabled}
                onKeyDown={handleKeyDown}
                className={`mt-[12px] max-h-[280px] overflow-y-auto rounded-[14px] border border-[#e3e8ef] transition-opacity motion-reduce:transition-none ${off}`}
            >
                {loading ? (
                    [0, 1, 2].map((i) => <div key={i} className="h-[56px] animate-pulse bg-[#f1f4f8] motion-reduce:animate-none" />)
                ) : filtered.length === 0 ? (
                    <div className="flex h-[112px] items-center justify-center text-[14px] text-[#8a94a6]">
                        {analyses.length === 0 ? EMPTY_TEXT : "찾는 상권 분석이 없어요."}
                    </div>
                ) : (
                    filtered.map((a, i) => {
                        const isSelected = a.id === selectedId;
                        return (
                            <div
                                key={a.id}
                                className={`group relative ${i < filtered.length - 1 ? "border-b border-[#eef1f5]" : ""}`}
                            >
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    tabIndex={enabled ? 0 : -1}
                                    onClick={() => onSelect(a.id)}
                                    className={`flex h-[56px] w-full cursor-pointer items-center gap-[12px] pl-[16px] text-left transition-colors motion-reduce:transition-none ${
                                        onDelete ? "pr-[56px]" : "pr-[16px]"
                                    } ${isSelected ? "border-l-[3px] border-l-[#2bb5a0] bg-[#effaf8]" : "hover:bg-[#f7f9fb]"}`}
                                >
                                    <span
                                        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                                            isSelected ? "border-[#13284a] bg-[#13284a]" : "border-[#c9d1dc] bg-white"
                                        }`}
                                    >
                                        {isSelected && <span className="h-[6px] w-[6px] rounded-full bg-white" />}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[15px] leading-[22px] font-bold text-[#111]">{a.title}</span>
                                        <span className="block truncate text-[13px] leading-[18px] text-[#8a94a6]">
                                            {a.region} · {formatSavedDate(a.savedAt)} 저장
                                        </span>
                                    </span>
                                    <span
                                        className={`shrink-0 text-[14px] font-bold ${
                                            a.score !== null && a.score >= 75 ? "text-[#13284a]" : "text-[#b7791f]"
                                        }`}
                                    >
                                        {a.score !== null ? `${a.score}점` : "-"}
                                    </span>
                                </button>
                                {onDelete && (
                                    <button
                                        type="button"
                                        tabIndex={enabled ? 0 : -1}
                                        aria-label={`${a.title} 목록에서 빼기`}
                                        title="목록에서 빼기"
                                        onClick={() => onDelete(a)}
                                        className="absolute top-1/2 right-[12px] flex h-[32px] w-[32px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#9aa4b5] transition-colors hover:bg-[#fdecec] hover:text-[#d14343] focus-visible:ring-[2px] focus-visible:ring-[#2bb5a0] focus-visible:outline-none motion-reduce:transition-none"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                            <path d="M3 6h18" />
                                            <path d="M8 6V4h8v2" />
                                            <path d="M6 6l1 14h10l1-14" />
                                            <path d="M10 11v5M14 11v5" />
                                        </svg>
                                    </button>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* 안내 문구 */}
            <div className="mt-[16px] flex min-h-[24px] items-center justify-between gap-[16px]">
                <p className="flex items-center gap-[8px] text-[14px] leading-[21px]">
                    {!enabled ? (
                        <span className="text-[#8a94a6]">상권 분석 없이 기획서 내용만으로 검토해요.</span>
                    ) : !loading && analyses.length === 0 ? (
                        <span className="text-[#8a94a6]">{EMPTY_TEXT}</span>
                    ) : selected ? (
                        <>
                            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#2bb5a0]">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                    <path d="M5 12l5 5 9-10" />
                                </svg>
                            </span>
                            <span className="text-[#0b7468]">
                                {selected.title} 분석 결과{selected.score !== null ? `(${selected.score}점)` : ""}를 기준으로 기획서를 검토해요.
                            </span>
                        </>
                    ) : notSaved ? (
                        <span className="text-[#b7791f]">선택한 분석이 저장 목록에 없어요. 상권 분석 결과를 저장한 뒤 다시 연결해 주세요.</span>
                    ) : (
                        <span className="text-[#8a94a6]">연결할 상권 분석을 선택해 주세요.</span>
                    )}
                </p>
                <Link href="/my-page/analyses" className="shrink-0 text-[13px] text-[#8a94a6] hover:underline">
                    마이페이지에서 관리 →
                </Link>
            </div>
        </section>
    );
}
