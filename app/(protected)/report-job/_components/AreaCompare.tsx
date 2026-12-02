"use client"

import Link from "next/link";
import { buildAnalysisResultHref, type AreaComparison, type CompareResult, type CompareRow, type LinkedAnalysis } from "../_lib/reportExport";

type Props = {
    analysis: LinkedAnalysis;
    comparison: AreaComparison | null;
};

const BADGE: Record<CompareResult, { label: string; cls: string }> = {
    MATCH: { label: "일치", cls: "bg-[#e6f6f3] text-[#1d8a7d]" },
    DIFF: { label: "차이", cls: "bg-[#fff3e6] text-[#c2410c]" },
    MISSING: { label: "기획서에 없음", cls: "bg-[#f1f3f5] text-[#6b6b6b]" },
};

const COLS = "grid grid-cols-[190px_270px_270px_1fr] items-center";

function GroupHeader({ title, hint }: { title: string; hint: string }) {
    return (
        <div className="flex h-[52px] items-center gap-[10px] border-b border-[#e8edf4] px-[24px]">
            <span className="text-[15px] font-bold text-[#1a3b71]">{title}</span>
            <span className="text-[14px] text-[#8a94a6]">{hint}</span>
        </div>
    );
}

function Row({ row }: { row: CompareRow }) {
    const b = BADGE[row.result];
    return (
        <div className={`${COLS} min-h-[76px] border-b border-[#e8edf4] py-[12px] ${row.diffText ? "bg-[#fffaf3]" : ""}`}>
            <span className="pl-[24px] text-[17px] font-semibold text-[#111]">{row.label}</span>
            <div className="pr-[16px]">
                <p className="text-[17px] font-medium text-[#111]">{row.analysisValue}</p>
                {row.analysisNote && <p className="mt-[2px] text-[14px] text-[#6b6b6b]">{row.analysisNote}</p>}
            </div>
            <div className="pr-[16px]">
                <p className={`text-[17px] font-medium ${row.planValue === null ? "text-[#8a94a6]" : "text-[#111]"}`}>{row.planValue ?? "—"}</p>
                {row.planNote && <p className="mt-[2px] text-[14px] text-[#6b6b6b]">{row.planNote}</p>}
            </div>
            <span className={`flex h-[30px] w-fit items-center rounded-full px-[12px] text-[14px] font-semibold ${b.cls}`}>
                {b.label}
                {row.result === "DIFF" && row.diffText ? ` ${row.diffText}` : ""}
            </span>
        </div>
    );
}

export default function AreaCompare({ analysis, comparison }: Props) {
    const title = [analysis.region, analysis.industry].filter(Boolean).join(" · ");
    const meta = [analysis.savedAt && `${analysis.savedAt} 저장`, analysis.score !== null && `종합 적합도 ${analysis.score}점`]
        .filter(Boolean)
        .join(" · ");

    const rows = comparison?.rows ?? [];
    const required = rows.filter((r) => r.group === "required");
    const detail = rows.filter((r) => r.group === "detail");
    const ready = Boolean(comparison?.detailReady);
    // 상세 조건이 준비되지 않았으면 필수 조건만 센다
    const counted = ready ? rows : required;
    const count = (r: CompareResult) => counted.filter((x) => x.result === r).length;
    const showDiffList = ready && comparison !== null && comparison.highlights.length > 0;

    return (
        <div className="flex gap-[68px]">
            <div className="w-[883px] min-w-0">
                {/* 연결된 상권 분석 */}
                <div className="flex h-[112px] items-center gap-[20px] rounded-[12px] border border-[#dde3ea] bg-white px-[24px]">
                    <span className="flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-[12px] bg-[#e6f6f3]">
                        <svg className="h-[28px] w-[28px] text-[#2bb3a3]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <circle cx="12" cy="12" r="3" fill="currentColor" />
                        </svg>
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-medium text-[#6b6b6b]">연결된 상권 분석</p>
                        <p className="truncate text-[20px] font-bold text-[#111]">{title}</p>
                        <p className="text-[15px] text-[#6b6b6b]">{meta}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-center gap-[8px]">
                        <Link
                            href={buildAnalysisResultHref(analysis)}
                            className="flex h-[48px] w-[200px] items-center justify-center rounded-full border border-[#13284a] bg-white text-[16px] font-semibold text-[#13284a] transition-colors hover:bg-[#f5f7fa]"
                        >
                            상권 분석 결과 보기 →
                        </Link>
                        <Link href="/report-job" className="text-[14px] text-[#6b6b6b] hover:underline">
                            다른 분석으로 바꾸기
                        </Link>
                    </div>
                </div>

                {comparison === null ? (
                    <div className="mt-[28px] flex h-[220px] flex-col items-center justify-center rounded-[16px] border border-dashed border-[#d5dde6] bg-[#f7f9fb] text-center">
                        <p className="text-[20px] font-bold text-[#111]">비교 결과를 만들지 못했어요</p>
                        <p className="mt-[8px] text-[15px] text-[#6b6b6b]">잠시 후 다시 불러와 주세요. 검토 점수에는 영향이 없어요.</p>
                    </div>
                ) : (
                    <>
                        {/* 요약 칩 */}
                        <div className="mt-[28px] flex items-center gap-[8px]">
                            <span className="flex h-[34px] items-center rounded-full bg-[#e6f6f3] px-[16px] text-[15px] font-semibold text-[#1d8a7d]">
                                일치 {count("MATCH")}
                            </span>
                            <span className="flex h-[34px] items-center rounded-full bg-[#fff3e6] px-[16px] text-[15px] font-semibold text-[#c2410c]">
                                차이 {count("DIFF")}
                            </span>
                            <span className="flex h-[34px] items-center rounded-full bg-[#f1f3f5] px-[16px] text-[15px] font-semibold text-[#6b6b6b]">
                                기획서에 없음 {count("MISSING")}
                            </span>
                            <span className="ml-[12px] text-[15px] text-[#6b6b6b]">
                                상권 분석에서 입력한 조건과 기획서에 적힌 내용을 나란히 비교했어요.
                            </span>
                        </div>

                        {/* 비교 표 */}
                        <div className="mt-[24px] overflow-hidden border-b border-[#e8edf4]">
                            <div className={`${COLS} h-[52px] border-b border-[#dde3ea] bg-[#f5f7fa] text-[15px] font-semibold text-[#6b6b6b]`}>
                                <span className="pl-[24px]">항목</span>
                                <span>상권 분석 결과</span>
                                <span>기획서 내용</span>
                                <span>판정</span>
                            </div>
                            <GroupHeader title="필수 조건" hint="지역 · 업종이 같아야 비교할 수 있어요" />
                            {required.map((r) => (
                                <Row key={r.key} row={r} />
                            ))}
                            {ready ? (
                                <>
                                    <GroupHeader title="상세 조건" hint="기획 단계에서 바뀔 수 있어서 참고용이에요" />
                                    {detail.map((r) => (
                                        <Row key={r.key} row={r} />
                                    ))}
                                </>
                            ) : (
                                <p className="flex h-[76px] items-center px-[24px] text-[15px] text-[#8a94a6]">
                                    세부 비교는 준비 중이에요
                                </p>
                            )}
                        </div>

                        {/* 안내 박스 */}
                        <div className="mt-[24px] flex items-start gap-[14px] rounded-[12px] bg-[#f5f7fa] px-[24px] py-[20px]">
                            <span className="mt-[1px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#8a94a6] text-[14px] font-bold text-white">
                                i
                            </span>
                            <p className="text-[15px] leading-[1.5] text-[#4b5563]">
                                &lsquo;차이&rsquo;는 잘못이 아니라 한 번 더 확인해 볼 부분이에요. 이 비교는 검토 점수에 반영되지 않고,
                                기획서의 숫자와 상권 데이터가 얼마나 맞는지 참고로 보여 드려요.
                            </p>
                        </div>
                    </>
                )}
            </div>

            {/* 확인해 볼 차이 (상세 조건이 준비됐을 때만) */}
            {showDiffList && comparison && (
                <aside className="flex-1 min-w-[420px]">
                    <h3 className="text-[24px] font-bold text-[#111]">확인해 볼 차이</h3>
                    <ol className="mt-[30px]">
                        {comparison.highlights.map((h, i) => (
                            <li key={h.key} className="flex gap-[11px] border-b border-[#e8edf4] py-[24px] first:pt-0">
                                <span
                                    className={`flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold text-white ${
                                        rows.find((r) => r.key === h.key)?.result === "MISSING" ? "bg-[#8a94a6]" : "bg-[#c2410c]"
                                    }`}
                                >
                                    {i + 1}
                                </span>
                                <div>
                                    <p className="text-[20px] font-bold leading-[30px] text-[#111]">{h.title}</p>
                                    <p className="mt-[4px] text-[16px] leading-[1.5] text-[#6b6b6b]">{h.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <Link
                        href="/analysis"
                        className="mt-[32px] flex h-[56px] items-center justify-center rounded-full bg-[#13284a] text-[17px] font-semibold text-white transition-opacity hover:opacity-90"
                    >
                        이 조건으로 상권 다시 분석하기 →
                    </Link>
                    <p className="mt-[12px] text-center text-[14px] text-[#8a94a6]">
                        기획서 내용(연령대 · 시간대 · 예산)을 입력값으로 채워 드려요
                    </p>
                </aside>
            )}
        </div>
    );
}
