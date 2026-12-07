"use client"

import { useState } from "react";
import Link from "next/link";
import { buildAnalysisResultHref, type LinkedAnalysis } from "../_lib/reportExport";
import {
    FIT_LABEL,
    FIT_ORDER,
    GROUPS,
    basisSummary,
    buildCheckItems,
    countFits,
    countVerdicts,
    fitOf,
    formatNumber,
    formatTimes,
    hasBar,
    isBasisOnly,
    type AreaComparison,
    type CompareGroup,
    type CompareRow,
    type CompareVerdict,
    type FitLevel,
} from "../_lib/marketCompare";

type Props = {
    analysis: LinkedAnalysis;
    comparison: AreaComparison | null;
};

// 그룹별 막대 구간 (왼쪽부터 순서대로)
const GROUP_BAR_SEGMENTS: { fit: FitLevel; label: string; color: string }[] = [
    { fit: "FIT", label: "적합", color: "#2bb3a3" },
    { fit: "REVIEW", label: "검토 필요", color: "#f2a05a" },
    { fit: "UNKNOWN", label: "확인 불가", color: "#b8c0cc" },
];

// 적합성 칩 색 (판정 색을 그대로 쓴다)
const FIT_TONE: Record<FitLevel, CompareVerdict> = { FIT: "MATCH", REVIEW: "DIFF", UNKNOWN: "MISSING_IN_PLAN" };

// 판정 뱃지 / 요약 칩 색
const TONE: Record<CompareVerdict, string> = {
    MATCH: "bg-[#e6f6f3] text-[#1d8a7d]",
    DIFF: "bg-[#fff3e6] text-[#c2410c]",
    BIG_DIFF: "bg-[#c2410c] text-white",
    MISSING_IN_PLAN: "bg-[#f1f3f5] text-[#6b6b6b]",
    NO_DATA: "border border-dashed border-[#c5ccd6] bg-[#fafbfc] text-[#8a94a6]",
};

const COLS = "grid grid-cols-[190px_270px_270px_1fr] items-center";

function Badge({ row }: { row: CompareRow }) {
    const fit = fitOf(row.verdict);
    const sub =
        fit === "REVIEW"
            ? isBasisOnly(row)
                ? `근거 보완 · ${basisSummary(row.basisMissing)}`
                : formatTimes(row.diffRate)
            : fit === "FIT" && row.diffRate !== null && row.diffRate < -20
              ? `${formatTimes(row.diffRate)} · 낮게 잡음`
              : row.verdict === "MISSING_IN_PLAN"
              ? "기획서에 없음"
              : row.verdict === "NO_DATA"
                ? "상권 데이터 준비 중"
                : null;
    // 근거 줄 톤: 검토 필요는 주황, 기획서에 없음은 진한 회색(작성자가 채울 수 있음), 데이터 준비 중은 옅은 회색 이탤릭(서비스 쪽 사정)
    const subTone =
        row.verdict === "BIG_DIFF"
            ? "font-semibold text-[#c2410c]"
            : fit === "REVIEW"
              ? "font-medium text-[#c2410c]"
              : fit === "FIT"
                ? "text-[#1d8a7d]"
                : row.verdict === "MISSING_IN_PLAN"
                  ? "font-medium text-[#4b5563]"
                  : "italic text-[#8a94a6]";
    return (
        <div className="flex min-h-[56px] flex-col items-start justify-center gap-[4px]">
            <span className={`flex h-[30px] w-fit items-center rounded-full px-[12px] text-[14px] font-semibold ${TONE[row.verdict]}`}>
                {FIT_LABEL[fit]}
            </span>
            {sub && <span className={`text-[13px] leading-[1.2] ${subTone}`}>{sub}</span>}
        </div>
    );
}

function Cell({ value, note, muted }: { value: string | null; note: string | null; muted?: boolean }) {
    return (
        <div className="pr-[16px]">
            <p className={`text-[17px] font-medium ${value === null ? "text-[#8a94a6]" : muted ? "text-[#6b6b6b]" : "text-[#111]"}`}>{value ?? "—"}</p>
            {note && <p className="mt-[2px] text-[14px] text-[#6b6b6b]">{note}</p>}
        </div>
    );
}

// 숫자 항목: 기획서 vs 상권 평균 막대 2개
function Bars({ row }: { row: CompareRow }) {
    if (!hasBar(row)) return null;
    const plan = row.planNumber as number;
    const avg = row.analysisNumber as number;
    const max = Math.max(plan, avg, 1);
    const bars = [
        { name: "기획서", n: plan, cls: row.verdict === "BIG_DIFF" ? "bg-[#c2410c]" : row.verdict === "DIFF" ? "bg-[#ea8a4a]" : "bg-[#2bb3a3]" },
        { name: "상권 평균", n: avg, cls: "bg-[#13284a]" },
    ];
    return (
        <div className="mt-[10px] flex flex-col gap-[6px] pl-[24px] pr-[24px]" aria-label={`${row.label} 기획서와 상권 평균 비교`}>
            {bars.map((b) => (
                <div key={b.name} className="flex items-center gap-[10px]">
                    <span className="w-[64px] shrink-0 text-[13px] text-[#6b6b6b]">{b.name}</span>
                    <div className="h-[10px] flex-1 rounded-full bg-[#eef1f5]">
                        <div
                            className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${b.cls}`}
                            style={{ width: `${Math.max(2, (b.n / max) * 100)}%` }}
                        />
                    </div>
                    <span className="w-[100px] shrink-0 text-right text-[13px] font-medium text-[#111]">{formatNumber(b.n, row.unit)}</span>
                </div>
            ))}
        </div>
    );
}

function Row({ row }: { row: CompareRow }) {
    const warn = row.verdict === "DIFF" || row.verdict === "BIG_DIFF";
    return (
        <div className={`border-b border-[#e8edf4] py-[12px] ${warn ? "bg-[#fffaf3]" : ""}`}>
            <div className={`${COLS} min-h-[56px]`}>
                <span className="pl-[24px] text-[17px] font-semibold text-[#111]">{row.label}</span>
                <Cell value={row.analysisValue} note={row.analysisNote} />
                <Cell value={row.planValue} note={row.planNote} />
                <Badge row={row} />
            </div>
            <Bars row={row} />
        </div>
    );
}

// "적합 2 · 검토 필요 1" (0개는 뺀다)
function countText(rows: CompareRow[]) {
    const c = countFits(rows);
    return FIT_ORDER.filter((f) => c[f] > 0)
        .map((f) => `${FIT_LABEL[f]} ${c[f]}`)
        .join(" · ");
}

function GroupSection({
    title,
    hint,
    rows,
    open,
    onToggle,
}: {
    title: string;
    hint: string;
    rows: CompareRow[];
    open: boolean;
    onToggle: () => void;
}) {
    return (
        <section>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                className="flex h-[52px] w-full items-center gap-[10px] border-b border-[#e8edf4] px-[24px] text-left transition-colors hover:bg-[#f9fafc] motion-reduce:transition-none"
            >
                <svg
                    className={`h-[16px] w-[16px] shrink-0 text-[#8a94a6] transition-transform motion-reduce:transition-none ${open ? "rotate-90" : ""}`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    aria-hidden="true"
                >
                    <path d="m9 5 7 7-7 7" />
                </svg>
                <span className="text-[15px] font-bold text-[#1a3b71]">{title}</span>
                <span className="text-[14px] text-[#8a94a6]">{hint}</span>
                <span className="ml-auto text-[14px] font-medium text-[#4b5563]">{countText(rows)}</span>
            </button>
            {open && rows.map((r) => <Row key={r.key} row={r} />)}
        </section>
    );
}

export default function AreaCompare({ analysis, comparison }: Props) {
    const title = [analysis.region, analysis.industry].filter(Boolean).join(" · ");
    const meta = [analysis.savedAt && `${analysis.savedAt} 저장`, analysis.score !== null && `종합 적합도 ${analysis.score}점`]
        .filter(Boolean)
        .join(" · ");

    const rows = comparison?.rows ?? [];
    const total = rows.length;
    const counts = countVerdicts(rows);
    const fitCounts = countFits(rows);
    const comparable = total - counts.NO_DATA;
    const checks = buildCheckItems(rows);
    const rowOf = (key: string) => rows.find((r) => r.key === key);
    const byGroup = GROUPS.map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.id) })).filter((g) => g.rows.length > 0);

    // 큰 차이가 있는 그룹은 처음부터 펼친다. 사용자가 누른 그룹만 따로 기억한다.
    const [toggled, setToggled] = useState<Partial<Record<CompareGroup, boolean>>>({});
    const isOpen = (id: CompareGroup, groupRows: CompareRow[]) =>
        toggled[id] ?? groupRows.some((r) => r.verdict === "BIG_DIFF");
    const toggle = (id: CompareGroup, groupRows: CompareRow[]) =>
        setToggled((t) => ({ ...t, [id]: !isOpen(id, groupRows) }));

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
                        <p className="text-[20px] font-bold text-[#111]">비교 결과를 만들지 못했습니다</p>
                        <p className="mt-[8px] text-[15px] text-[#6b6b6b]">잠시 후 다시 불러와 주세요. 검토 점수에는 영향이 없습니다.</p>
                    </div>
                ) : (
                    <>
                        {/* 맨 위 요약 */}
                        <div className="mt-[28px] rounded-[16px] border border-[#dde3ea] bg-white px-[24px] py-[22px]">
                            <div className="flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px]">
                                <p className="text-[20px] font-bold text-[#111]">
                                    {comparable === 0 ? (
                                        "상권 데이터가 준비되면 비교 결과를 표시합니다"
                                    ) : (
                                        <>
                                            기획서 가정 <span className="text-[28px] font-extrabold tabular-nums text-[#111]">{comparable}</span>개 중{" "}
                                            <span className="text-[28px] font-extrabold tabular-nums text-[#1d8a7d]">{counts.MATCH}</span>개가 상권 데이터에 적합합니다
                                        </>
                                    )}
                                </p>
                                {counts.NO_DATA > 0 && (
                                    <span className="text-[14px] text-[#8a94a6]">상권 데이터 준비 중 {counts.NO_DATA}개</span>
                                )}
                            </div>
                            <ul className="mt-[16px] flex flex-col gap-[10px]" aria-label="그룹별 판정 비율">
                                {byGroup.map((g) => {
                                    const match = g.rows.filter((r) => r.verdict === "MATCH").length;
                                    const pending = g.rows.filter((r) => r.verdict === "NO_DATA").length;
                                    const gComparable = g.rows.length - pending;
                                    const review = g.rows.filter((r) => fitOf(r.verdict) === "REVIEW").length;
                                    const allPending = gComparable === 0;
                                    const segments = GROUP_BAR_SEGMENTS.map((seg) => ({
                                        ...seg,
                                        count: g.rows.filter((r) => r.verdict !== "NO_DATA" && fitOf(r.verdict) === seg.fit).length,
                                    })).filter((seg) => seg.count > 0);
                                    const ariaParts = [
                                        ...segments.map((seg) => `${seg.label} ${seg.count}`),
                                        ...(pending > 0 ? [`준비 중 ${pending}`] : []),
                                    ];
                                    return (
                                        <li key={g.id} className="flex min-h-[34px] items-center gap-[12px]">
                                            <span className="w-[100px] shrink-0 text-[15px] font-medium text-[#4b5563]">{g.title}</span>
                                            <div
                                                className={`flex h-[12px] flex-1 overflow-hidden rounded-full ${
                                                    allPending ? "border border-dashed border-[#c5ccd6] bg-[#fafbfc]" : "bg-[#eef1f5]"
                                                }`}
                                                role="img"
                                                aria-label={allPending ? `${g.title} 준비 중 ${pending}` : `${g.title} ${ariaParts.join(", ")}`}
                                            >
                                                {!allPending &&
                                                    segments.map((seg, i) => (
                                                        <div
                                                            key={seg.fit}
                                                            title={`${seg.label} ${seg.count}개`}
                                                            className={`h-full transition-[width] duration-500 motion-reduce:transition-none ${
                                                                i > 0 ? "border-l-[2px] border-white" : ""
                                                            }`}
                                                            style={{ width: `${(seg.count / gComparable) * 100}%`, backgroundColor: seg.color }}
                                                        />
                                                    ))}
                                            </div>
                                            <span className="flex w-[120px] shrink-0 flex-col whitespace-nowrap items-end leading-tight">
                                                {allPending ? (
                                                    <span className="text-[14px] text-[#8a94a6]">준비 중</span>
                                                ) : (
                                                    <>
                                                        <span className="text-[14px] font-semibold text-[#111]">
                                                            {match}/{gComparable}
                                                        </span>
                                                        {(review > 0 || pending > 0) && (
                                                            <span className="text-[12px] text-[#8a94a6]">
                                                                {review > 0 && <span className="text-[#c2410c]">검토 필요 {review}</span>}
                                                                {review > 0 && pending > 0 && " · "}
                                                                {pending > 0 && `준비 중 ${pending}`}
                                                            </span>
                                                        )}
                                                    </>
                                                )}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                            <div className="mt-[14px] flex items-center justify-end gap-[16px] text-[13px] text-[#6b6b6b]" aria-hidden="true">
                                {GROUP_BAR_SEGMENTS.map((seg) => (
                                    <span key={seg.fit} className="flex items-center gap-[6px]">
                                        <span className="h-[10px] w-[10px] rounded-full" style={{ backgroundColor: seg.color }} />
                                        {seg.label}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* 요약 칩 (0개는 숨김) */}
                        <div className="mt-[20px] flex flex-wrap items-center gap-[8px]">
                            {FIT_ORDER.filter((f) => fitCounts[f] > 0).map((f) => (
                                <span key={f} className={`flex h-[34px] items-center rounded-full px-[16px] text-[15px] font-semibold ${TONE[FIT_TONE[f]]}`}>
                                    {FIT_LABEL[f]} {fitCounts[f]}
                                </span>
                            ))}
                            <span className="ml-[12px] text-[15px] text-[#6b6b6b]">
                                상권 분석의 조건과 기획서에 적힌 내용을 나란히 비교했습니다.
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
                            {byGroup.map((g) => (
                                <GroupSection
                                    key={g.id}
                                    title={g.title}
                                    hint={g.hint}
                                    rows={g.rows}
                                    open={isOpen(g.id, g.rows)}
                                    onToggle={() => toggle(g.id, g.rows)}
                                />
                            ))}
                        </div>

                        {/* 안내 박스 */}
                        <div className="mt-[24px] flex items-start gap-[14px] rounded-[12px] bg-[#f5f7fa] px-[24px] py-[20px]">
                            <span className="mt-[1px] flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#8a94a6] text-[14px] font-bold text-white">
                                i
                            </span>
                            <p className="text-[15px] leading-[1.5] text-[#4b5563]">
                                &lsquo;검토 필요&rsquo;는 평가가 아니라 한 번 더 확인할 항목입니다. 상권 수치는 지역과 업종의 평균값이며
                                개별 점포의 실적을 뜻하지 않습니다. 이 비교는 검토 점수에 반영되지 않습니다.
                                <br />
                                숫자 항목은 상권 평균의 1.2배 이내면 &lsquo;적합&rsquo;, 넘으면 &lsquo;검토 필요&rsquo;(1.5배를 넘으면 진한 색)로 표시합니다.
                                예상 매출을 평균보다 낮게(보수적으로) 잡은 경우는 &lsquo;적합&rsquo;이고, 동종 점포 수는 데이터보다 적게 잡은 경우만 확인합니다.
                                기획서에 내용이 없거나 상권 데이터가 없으면 &lsquo;확인 불가&rsquo;로 표시합니다.
                            </p>
                        </div>
                    </>
                )}
            </div>

            {/* 먼저 확인할 항목 (큰 차이 → 차이 → 기획서에 없음, 최대 5개). 적합도가 낮은 항목마다 무엇을 어떻게 고칠지 보여 준다 */}
            {comparison !== null && comparable > 0 && (
                <aside className="flex-1 min-w-[420px]">
                    <h3 className="text-[24px] font-bold text-[#111]">먼저 확인할 항목</h3>
                    {checks.length === 0 ? (
                        <div className="mt-[30px] flex flex-col items-center rounded-[16px] border border-[#bfe6df] bg-[#e6f6f3] px-[24px] py-[36px] text-center">
                            <span className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#1d8a7d] text-white">
                                <svg className="h-[28px] w-[28px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                                    <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                            <p className="mt-[16px] text-[18px] font-bold text-[#1d8a7d]">비교한 항목이 모두 상권 데이터에 적합합니다</p>
                            <p className="mt-[6px] text-[15px] leading-[1.5] text-[#4b5563]">
                                기획서 가정 {comparable}개를 상권 데이터와 대조했습니다.
                                {counts.NO_DATA > 0 && ` 상권 데이터가 없는 ${counts.NO_DATA}개 항목은 확인하지 못했습니다.`}
                            </p>
                        </div>
                    ) : (
                        <ol className="mt-[30px]">
                            {checks.map((h, i) => (
                                <li key={h.key} className="flex gap-[11px] border-b border-[#e8edf4] py-[24px] first:pt-0">
                                    <span
                                        className={`flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold text-white ${
                                            h.verdict === "BIG_DIFF"
                                                ? "bg-[#c2410c]"
                                                : h.verdict === "MATCH"
                                                  ? "bg-[#2bb3a3]"
                                                  : h.verdict === "DIFF" ? "bg-[#ea8a4a]" : "bg-[#8a94a6]"
                                        }`}
                                    >
                                        {i + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-[8px]">
                                            <p className="text-[20px] font-bold leading-[30px] text-[#111]">{h.title}</p>
                                            <span className={`rounded-full px-[10px] py-[2px] text-[13px] font-semibold ${TONE[h.verdict]}`}>{h.tag}</span>
                                        </div>
                                        {rowOf(h.key)?.planQuote && (
                                            <p className="mt-[8px] text-[14px] leading-[1.5] text-[#6b6b6b]">
                                                기획서: “{rowOf(h.key)?.planQuote}”
                                            </p>
                                        )}
                                        {(rowOf(h.key)?.basisMissing.length ?? 0) > 0 && (
                                            <ul className="mt-[8px] flex flex-wrap items-center gap-[6px]" aria-label="빠진 근거">
                                                <li className="mr-[2px] text-[13px] text-[#8a94a6]">빠진 근거</li>
                                                {rowOf(h.key)?.basisMissing.map((b) => (
                                                    <li key={b} className={`rounded-full px-[10px] py-[2px] text-[13px] font-medium ${TONE.MISSING_IN_PLAN}`}>
                                                        {b}
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        <p className="mt-[10px] rounded-r-[8px] border-l-[3px] border-[#1a3b71] bg-[#f3f6fb] px-[14px] py-[10px] text-[16px] leading-[1.55] text-[#111]">
                                            <span className="mr-[6px] font-bold text-[#1a3b71]">수정 방법</span>
                                            {h.fix}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    )}
                    {checks.length > 0 && (
                        <>
                            <Link
                                href="/analysis"
                                className="mt-[32px] flex h-[56px] items-center justify-center rounded-full bg-[#13284a] text-[17px] font-semibold text-white transition-opacity hover:opacity-90"
                            >
                                이 조건으로 상권 다시 분석하기 →
                            </Link>
                            <p className="mt-[12px] text-center text-[14px] text-[#8a94a6]">
                                기획서 내용(연령대 · 시간대 · 예산)을 입력값으로 채워 드립니다
                            </p>
                        </>
                    )}
                </aside>
            )}
        </div>
    );
}
