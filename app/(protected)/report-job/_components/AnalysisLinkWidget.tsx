"use client";

import Link from "next/link";
import { formatSavedDate, type SavedAnalysis } from "../_lib/analysisLink";

type Props = {
    enabled: boolean;
    onToggle: (v: boolean) => void;
    analyses: SavedAnalysis[];
    loading: boolean;
    selectedId: number | null;
    onSelect: (id: number) => void;
};

export default function AnalysisLinkWidget({ enabled, onToggle, analyses, loading, selectedId, onSelect }: Props) {
    const selected = analyses.find((a) => a.id === selectedId) ?? null;
    const shortName = selected ? selected.regionDetail || selected.title.split("·")[0].trim() : undefined;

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

            {/* 분석 카드 */}
            <div
                role="radiogroup"
                aria-label="연결할 상권 분석"
                className={`mt-[23px] grid grid-cols-3 gap-[16px] transition-opacity ${enabled ? "" : "pointer-events-none opacity-40"}`}
                aria-disabled={!enabled}
            >
                {loading
                    ? [0, 1].map((i) => <div key={i} className="h-[88px] rounded-[14px] bg-[#f1f4f8] animate-pulse" />)
                    : analyses.slice(0, 2).map((a) => {
                          const isSelected = a.id === selectedId;
                          return (
                              <button
                                  key={a.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  tabIndex={enabled ? 0 : -1}
                                  onClick={() => onSelect(a.id)}
                                  className={`flex h-[88px] items-center gap-[14px] rounded-[14px] px-[20px] text-left transition-colors cursor-pointer ${
                                      isSelected
                                          ? "border-[1.5px] border-[#2bb5a0] bg-[#effaf8]"
                                          : "border border-[#e3e8ef] bg-white hover:bg-[#f7f9fb]"
                                  }`}
                              >
                                  <span
                                      className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
                                          isSelected ? "border-[#13284a] bg-[#13284a]" : "border-[#c9d1dc] bg-white"
                                      }`}
                                  >
                                      {isSelected && <span className="h-[8px] w-[8px] rounded-full bg-white" />}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                      <span className="block truncate text-[16px] leading-[24px] font-bold text-[#111]">{a.title}</span>
                                      <span className="block text-[13px] leading-[20px] text-[#8a94a6]">
                                          {a.industryName} · {formatSavedDate(a.savedAt)} 저장
                                      </span>
                                  </span>
                                  <ScoreRing score={a.score} />
                              </button>
                          );
                      })}

                {/* 새 상권 분석하기 */}
                <Link
                    href="/analysis"
                    tabIndex={enabled ? 0 : -1}
                    className="group flex h-[88px] items-center gap-[12px] rounded-[14px] border border-dashed border-[#c9d1dc] bg-[#f7f9fb] px-[18px] transition-colors hover:bg-[#eef3f8]"
                >
                    <span className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-[#13284a] text-[16px] font-bold text-white">
                        +
                    </span>
                    <span className="flex-1">
                        <span className="block text-[16px] leading-[24px] font-bold text-[#111]">새 상권 분석하기</span>
                        <span className="block text-[13px] leading-[20px] text-[#8a94a6]">분석도구로 이동해요</span>
                    </span>
                    <span
                        aria-hidden
                        className="text-[18px] text-[#8a94a6] transition-transform group-hover:translate-x-[3px] motion-reduce:transition-none"
                    >
                        →
                    </span>
                </Link>
            </div>

            {/* 안내 문구 */}
            <p className="mt-[16px] flex min-h-[24px] items-center gap-[8px] text-[14px] leading-[21px]">
                {!enabled ? (
                    <span className="text-[#8a94a6]">상권 분석 없이 기획서 내용만으로 검토해요.</span>
                ) : !loading && analyses.length === 0 ? (
                    <span className="text-[#8a94a6]">저장된 상권 분석이 없어요. 새 상권 분석을 먼저 진행해 보세요.</span>
                ) : selected ? (
                    <>
                        <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#2bb5a0]">
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <path d="M5 12l5 5 9-10" />
                            </svg>
                        </span>
                        <span className="text-[#0b7468]">
                            {shortName} 분석 결과{selected.score !== null ? `(${selected.score}점)` : ""}를 기준으로 기획서를 검토해요.
                        </span>
                    </>
                ) : (
                    <span className="text-[#8a94a6]">연결할 상권 분석을 선택해 주세요.</span>
                )}
            </p>
        </section>
    );
}

// 점수 링: 75점 이상 청록, 미만 주황
function ScoreRing({ score }: { score: number | null }) {
    const hasScore = score !== null;
    const good = hasScore && score >= 75;
    const r = 22;
    const c = 2 * Math.PI * r;
    return (
        <span className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
            <svg width="52" height="52" viewBox="0 0 52 52" className="-rotate-90" aria-hidden>
                <circle cx="26" cy="26" r={r} fill="none" stroke={good ? "#dff6f2" : "#fdeccc"} strokeWidth="5" />
                {hasScore && (
                    <circle
                        cx="26"
                        cy="26"
                        r={r}
                        fill="none"
                        stroke={good ? "#2bb5a0" : "#f5a524"}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={c}
                        strokeDashoffset={c * (1 - Math.min(score, 100) / 100)}
                    />
                )}
            </svg>
            <span className={`absolute text-[16px] font-bold ${good ? "text-[#13284a]" : "text-[#b7791f]"}`}>{hasScore ? score : "-"}</span>
        </span>
    )
}