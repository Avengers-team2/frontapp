"use client"

import type { FinanceCheck, FixItem, Notice } from "../_lib/reportExport";
import { isUnreadable } from "../_lib/reportExport";
import { FIT_LABEL, type FitLevel } from "../_lib/marketCompare";
import Reveal from "./Reveal";

type Props = {
    checks: FinanceCheck[];
    fixes?: FixItem[]; // 위쪽 보완할 점 (같은 문장이면 여기선 짧게)
    notices?: Notice[]; // 위쪽 "보완하면 좋은 내용". 재무 안내가 있는 항목은 같은 안내(수정 방법·없는 값)를 여기서 다시 보여 주지 않는다
    empty?: boolean; // 재무 값이 하나도 없음 → 카드 대신 안내 박스 1개 + 필요한 값 목록
    checklist?: string[]; // empty 일 때 기획서에 적어야 할 값
    missingSummary?: string | null; // "재무 검산 7개 중 N개는 기획서에 값이 없어 확인하지 못했습니다."
    fileType: string;
    onOpenOriginal: () => void; // 원본 기획서 탭으로 이동
};

// 상권 비교 탭과 같은 색
const BADGE: Record<FitLevel, { color: string; bg: string }> = {
    FIT: { color: "#1d8a7d", bg: "#e6f6f3" },
    REVIEW: { color: "#c2410c", bg: "#fff3e6" },
    UNKNOWN: { color: "#6b6b6b", bg: "#f1f3f5" },
};

// 백엔드가 fix 를 주지 않았을 때만 쓰는 기본 문장
const FALLBACK_FIX: Partial<Record<FitLevel, string>> = {
    REVIEW: "기획서의 합계와 항목 숫자가 맞는지 확인해 주세요.",
    UNKNOWN: "이 숫자의 근거(산출 방법)를 기획서에 적어 주세요.",
};

// 검토 필요 → 확인 불가 → 적합(보완 있음) → 적합(보완 없음) (같은 순위끼리는 받은 순서 그대로)
const rankOf = (c: FinanceCheck) => (c.fit === "REVIEW" ? 0 : c.fit === "UNKNOWN" ? 1 : c.fix ? 2 : 3);

// 긴 합산식("A + B + C … = 합계")이면 합계와 구성 항목으로 나눈다 (구성 항목 3개 초과일 때만)
function splitSum(original: string): { total: string | null; parts: string[] } | null {
    const eq = original.lastIndexOf("=");
    const left = eq >= 0 ? original.slice(0, eq) : original;
    const parts = left.split("+").map((p) => p.trim()).filter(Boolean);
    if (parts.length <= 3) return null;
    return { total: eq >= 0 ? original.slice(eq + 1).trim() || null : null, parts };
}

const norm = (v: string) => v.replace(/\s+/g, "");
// 위쪽 보완할 점 몇 번째와 같은 문장인지 (없으면 0)
const fixNumber = (fixes: FixItem[], text: string) => fixes.findIndex((f) => norm(f.text) === norm(text)) + 1;

const IMAGE_TYPES = ["png", "jpg", "jpeg"];

// 값이 없는 게 아니라 월 순이익이 0 이하라 계산하지 못한 경우 (missingInputs 는 비어 있고 안내 문장만 있다)
const isNotComputable = (c: FinanceCheck) => c.rawResult === "근거 누락" && c.missingInputs.length === 0 && !!c.missingNote;

export default function FinanceCheckList({ checks, fixes = [], notices = [], empty = false, checklist = [], missingSummary = null, fileType, onOpenOriginal }: Props) {
    // 백엔드가 준 점검 결과가 없으면 영역 전체를 숨긴다
    if (checks.length === 0) return null;

    // 재무 값이 하나도 없으면 7개 카드를 모두 "정보 누락"으로 채우지 않고 안내 박스 하나로 대신한다
    const noticed = new Set(notices.filter((n) => n.type === "FINANCE_MISSING" || n.type === "FINANCE_MISMATCH").map((n) => n.label));
    // 재무 값이 하나도 없는 문서: 항목별 안내가 이미 위에 있으면 이 영역은 그리지 않는다 (값이 없는 표를 되풀이하지 않기 위함)
    if (empty && noticed.size > 0) return null;

    if (empty && checklist.length > 0) {
        return (
            <div className="mt-[56px]">
                <Reveal>
                    <h3 className="text-[24px] font-bold text-[#111]">재무 수치 점검</h3>
                </Reveal>
                <Reveal className="mt-[20px] rounded-[14px] border border-[#f5d5b8] bg-[#fff3e6] px-[24px] py-[20px]">
                    <p className="text-[17px] font-bold text-[#c2410c]">기획서에서 재무 수치를 찾지 못했어요</p>
                    <p className="mt-[6px] text-[15px] leading-[1.55] text-[#2b2b2b] break-keep">
                        창업 비용·매출·운영 비용 같은 숫자가 없어 재무 검산 {checks.length}개를 하지 못했습니다. 아래 값을 기획서에 적으면 검산할 수 있어요.
                    </p>
                    <ul className="mt-[12px] flex flex-col gap-[6px]">
                        {checklist.map((item) => (
                            <li key={item} className="flex items-start gap-[8px] text-[15px] leading-[1.5] text-[#2b2b2b] break-keep">
                                <span className="mt-[2px] shrink-0 text-[#c2410c]" aria-hidden="true">☐</span>
                                {item}
                            </li>
                        ))}
                    </ul>
                </Reveal>
            </div>
        );
    }

    const needCount = checks.filter((c) => c.fit !== "FIT").length;
    const sorted = [...checks].sort((a, b) => rankOf(a) - rankOf(b));
    const isImage = IMAGE_TYPES.includes(fileType);

    return (
        <div className="mt-[56px]">
            <Reveal>
                <h3 className="text-[24px] font-bold text-[#111]">재무 수치 점검</h3>
            </Reveal>

            {isImage && (
                <div className="mt-[20px] flex items-start gap-[12px] rounded-[14px] border border-[#cfeee8] bg-[#f0f8f7] px-[20px] py-[14px]">
                    <svg
                        className="mt-[2px] h-[24px] w-[24px] shrink-0 text-[#2bb3a3]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4" />
                        <path d="M12 8h.01" />
                    </svg>
                    <div className="text-[15px] leading-[24px] text-[#0b5e55]">
                        <p>이미지에서 읽은 숫자는 실제와 다를 수 있어요. 원본 기획서와 한 번 더 비교해 확인해 주세요.</p>
                        {/* 확인할 항목이 있으면 아래 버튼 하나로 안내한다 (같은 동작의 버튼 중복 방지) */}
                        {needCount === 0 && (
                            <button
                                type="button"
                                onClick={onOpenOriginal}
                                className="mt-[8px] h-[36px] px-[16px] rounded-full border border-[#2bb3a3] bg-white text-[14px] font-semibold text-[#0b5e55] cursor-pointer transition-colors hover:bg-[#e6f6f3]"
                            >
                                원본 기획서 보기
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* 요약 */}
            <p className="mt-[20px] text-[17px] font-semibold text-[#111]">
                {needCount > 0
                    ? `재무 항목 ${checks.length}개 중 ${needCount}개를 먼저 확인해 주세요`
                    : `재무 항목 ${checks.length}개의 계산과 근거가 확인됩니다`}
            </p>
            {missingSummary && noticed.size === 0 && <p className="mt-[8px] text-[15px] leading-[1.5] text-[#c2410c]">{missingSummary}</p>}
            {needCount > 0 && (
                <button
                    type="button"
                    onClick={onOpenOriginal}
                    className="mt-[12px] h-[40px] px-[18px] rounded-full bg-[#13284a] text-[14px] font-semibold text-white cursor-pointer transition-colors hover:bg-[#1d3a66] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100"
                >
                    원본 기획서 탭에서 확인하기
                </button>
            )}

            {/* 항목 카드 */}
            <ul className="mt-[20px] flex flex-col gap-[12px]">
                {sorted.map((c, i) => {
                    const badge = BADGE[c.fit];
                    const isFit = c.fit === "FIT";
                    const hasNotice = noticed.has(c.label); // 위쪽 안내가 이미 "무엇이 없는지·어떻게 고치는지"를 알려 준다
                    const fix = isFit || hasNotice ? null : (c.fix ?? c.missingNote ?? FALLBACK_FIX[c.fit]);
                    const notComputable = isNotComputable(c);
                    const tip = isFit ? c.fix : null; // 적합이지만 보완하면 좋은 점
                    const sum = c.original && !isUnreadable(c.original) ? splitSum(c.original) : null;
                    return (
                        <Reveal as="li" key={`${c.label}-${i}`} className="rounded-[14px] border border-[#e8edf4] bg-white px-[20px] py-[16px]">
                            <div className="flex items-start justify-between gap-[12px]">
                                <p className="min-w-0 text-[20px] font-bold text-[#111] break-keep">{c.label}</p>
                                <span
                                    className="shrink-0 h-[28px] px-[12px] flex items-center rounded-full text-[14px] font-bold"
                                    style={{ color: badge.color, backgroundColor: badge.bg }}
                                >
                                    {isFit ? "계산 일치" : notComputable ? "계산 불가" : FIT_LABEL[c.fit]}
                                </span>
                            </div>
                            {c.fit === "UNKNOWN" && !hasNotice && c.missingInputs.length > 0 && (
                                <div className="mt-[8px] flex flex-wrap gap-[6px]">
                                    {c.missingInputs.map((name) => (
                                        <span
                                            key={name}
                                            className="inline-flex h-[26px] items-center rounded-full bg-[#f1f3f5] px-[10px] text-[13px] font-semibold text-[#5b6577]"
                                        >
                                            {name} 없음
                                        </span>
                                    ))}
                                </div>
                            )}
                            {tip && (
                                <span className="mt-[6px] inline-flex h-[24px] items-center rounded-full bg-[#f1fbf8] px-[10px] text-[13px] font-bold text-[#0b7468]">
                                    보완하면 좋은 점 있음
                                </span>
                            )}
                            {c.fitReason && <p className="mt-[4px] text-[15px] leading-[1.5] text-[#6b6b6b] break-keep">{c.fitReason}</p>}
                            {isUnreadable(c.original) ? (
                                <p className="mt-[6px] text-[17px] text-[#6b6b6b]">읽지 못했어요</p>
                            ) : sum ? (
                                <div className="mt-[6px]">
                                    {sum.total ? (
                                        <p className="text-[20px] font-bold text-[#2b2b2b] [overflow-wrap:anywhere]">{sum.total}</p>
                                    ) : (
                                        <p className="text-[17px] font-semibold text-[#2b2b2b]">합산 항목 {sum.parts.length}개</p>
                                    )}
                                    <details className="mt-[4px] text-[15px] text-[#6b6b6b]">
                                        <summary className="cursor-pointer font-semibold text-[#0b7468]">자세히 보기</summary>
                                        <ul className="mt-[6px] flex flex-col gap-[2px] leading-[1.5]">
                                            {sum.parts.map((p, k) => (
                                                <li key={`${k}-${p}`} className="[overflow-wrap:anywhere]">+ {p}</li>
                                            ))}
                                        </ul>
                                    </details>
                                </div>
                            ) : (
                                <p className="mt-[6px] text-[17px] font-semibold text-[#2b2b2b] [overflow-wrap:anywhere]">{c.original}</p>
                            )}
                            {c.formula && <p className="mt-[4px] text-[15px] leading-[1.5] text-[#6b6b6b] break-keep [overflow-wrap:anywhere]">{c.formula}</p>}
                            {fix && (
                                <p className="mt-[10px] rounded-r-[8px] border-l-[3px] border-[#1a3b71] bg-[#f3f6fb] px-[14px] py-[10px] text-[17px] leading-[1.55] text-[#111] break-keep">
                                    <span className="mr-[6px] font-bold text-[#1a3b71]">수정 방법</span>
                                    {fixNumber(fixes, fix) > 0 ? `위 보완할 점 ${fixNumber(fixes, fix)}번을 따라 고쳐 주세요.` : fix}
                                </p>
                            )}
                            {tip && (
                                <div className="mt-[8px]">
                                    <p className="text-[15px] font-bold text-[#0b7468]">보완하면 좋은 점</p>
                                    <p className="mt-[8px] rounded-[10px] border-l-[3px] border-[#2bb3a3] bg-[#f1fbf8] px-[12px] py-[10px] text-[17px] leading-[1.6] text-[#3a4456] break-keep">
                                        {fixNumber(fixes, tip) > 0 ? `위 보완할 점 ${fixNumber(fixes, tip)}번을 참고해 주세요.` : tip}
                                    </p>
                                </div>
                            )}
                        </Reveal>
                    );
                })}
            </ul>
        </div>
    );
}
