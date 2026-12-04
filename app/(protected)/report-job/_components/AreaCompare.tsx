"use client"

import { useState } from "react";
import Link from "next/link";
import { buildAnalysisResultHref, type LinkedAnalysis } from "../_lib/reportExport";
import {
    GROUPS,
    VERDICT_LABEL,
    VERDICT_ORDER,
    buildCheckItems,
    countVerdicts,
    formatNumber,
    formatRate,
    hasBar,
    type AreaComparison,
    type CompareGroup,
    type CompareRow,
    type CompareVerdict,
} from "../_lib/marketCompare";

type Props = {
    analysis: LinkedAnalysis;
    comparison: AreaComparison | null;
};

// 그룹별 막대 구간 (왼쪽부터 순서대로)
const GROUP_BAR_SEGMENTS: { verdict: CompareVerdict; label: string; color: string }[] = [
    { verdict: "MATCH", label: "일치", color: "#2bb3a3" },
    { verdict: "DIFF", label: "차이", color: "#f2a05a" },
    { verdict: "BIG_DIFF", label: "큰 차이", color: "#c2410c" },
    { verdict: "MISSING_IN_PLAN", label: "기획서에 없음", color: "#b8c0cc" },
];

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
    const rate = row.verdict === "DIFF" || row.verdict === "BIG_DIFF" ? formatRate(row.diffRate) : null;
    const label = row.verdict === "NO_DATA" ? "상권 데이터 준비 중" : VERDICT_LABEL[row.verdict];
    return (
        <span className={`flex h-[30px] w-fit items-center rounded-full px-[12px] text-[14px] font-semibold ${TONE[row.verdict]}`}>
            {label}
            {rate ? ` ${rate}` : ""}
        </span>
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
            <div className={`${COLS} min-h-[52px]`}>
                <span className="pl-[24px] text-[17px] font-semibold text-[#111]">{row.label}</span>
                <Cell value={row.analysisValue} note={row.analysisNote} />
                <Cell value={row.planValue} note={row.planNote} />
                <Badge row={row} />
            </div>
            <Bars row={row} />
        </div>
    );
}

// "일치 2 · 차이 1" (0개는 뺀다)
function countText(rows: CompareRow[]) {
    const c = countVerdicts(rows);
    return VERDICT_ORDER.filter((v) => c[v] > 0)
        .map((v) => `${VERDICT_LABEL[v]} ${c[v]}`)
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
    const comparable = total - counts.NO_DATA;
    const checks = buildCheckItems(rows);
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
                        <p className="text-[20px] font-bold text-[#111]">비교 결과를 만들지 못했어요</p>
                        <p className="mt-[8px] text-[15px] text-[#6b6b6b]">잠시 후 다시 불러와 주세요. 검토 점수에는 영향이 없어요.</p>
                    </div>
                ) : (
                    <>
                        {/* 맨 위 요약 */}
                        <div className="mt-[28px] rounded-[16px] border border-[#dde3ea] bg-white px-[24px] py-[22px]">
                            <div className="flex flex-wrap items-baseline gap-x-[12px] gap-y-[4px]">
                                <p className="text-[20px] font-bold text-[#111]">
                                    {comparable === 0 ? (
                                        "상권 데이터가 준비되면 비교 결과를 보여 드려요"
                                    ) : (
                                        <>
                                            기획서 가정 {comparable}개 중 <span className="text-[#1d8a7d]">{counts.MATCH}개</span>가 상권 데이터와 맞아요
                                        </>
                                    )}
                                </p>
                                {counts.NO_DATA > 0 && (
                                    <span className="text-[14px] text-[#8a94a6]">상권 데이터 준비 중 {counts.NO_DATA}개</span>
                                )}
                            </div>
                            <ul className="mt-[16px] flex flex-col gap-[10px]">
                                {byGroup.map((g) => {
                                    const match = g.rows.filter((r) => r.verdict === "MATCH").length;
                                    const pending = g.rows.filter((r) => r.verdict === "NO_DATA").length;
                                    const gComparable = g.rows.length - pending;
                                    const allPending = gComparable === 0;
                                    const segments = GROUP_BAR_SEGMENTS.map((seg) => ({
                                        ...seg,
                                        count: g.rows.filter((r) => r.verdict === seg.verdict).length,
                                    })).filter((seg) => seg.count > 0);
                                    const ariaParts = [
                                        `일치 ${match}`,
                                        ...segments.filter((seg) => seg.verdict !== "MATCH").map((seg) => `${seg.label} ${seg.count}`),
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
                                                            key={seg.verdict}
                                                            title={`${seg.label} ${seg.count}개`}
                                                            className={`h-full transition-[width] duration-500 motion-reduce:transition-none ${
                                                                i > 0 ? "border-l-[2px] border-white" : ""
                                                            }`}
                                                            style={{ width: `${(seg.count / gComparable) * 100}%`, backgroundColor: seg.color }}
                                                        />
                                                    ))}
                                            </div>
                                            <span className="flex w-[64px] shrink-0 flex-col items-end leading-tight">
                                                {allPending ? (
                                                    <span className="text-[14px] text-[#8a94a6]">준비 중</span>
                                                ) : (
                                                    <>
                                                        <span className="text-[14px] font-semibold text-[#111]">
                                                            {match}/{gComparable}
                                                        </span>
                                                        {pending > 0 && <span className="text-[12px] text-[#8a94a6]">준비 중 {pending}</span>}
                                                    </>
                                                )}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>

                        {/* 요약 칩 (0개는 숨김) */}
                        <div className="mt-[20px] flex flex-wrap items-center gap-[8px]">
                            {VERDICT_ORDER.filter((v) => counts[v] > 0).map((v) => (
                                <span key={v} className={`flex h-[34px] items-center rounded-full px-[16px] text-[15px] font-semibold ${TONE[v]}`}>
                                    {VERDICT_LABEL[v]} {counts[v]}
                                </span>
                            ))}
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
                                &lsquo;차이&rsquo;는 잘못이 아니라 한 번 더 확인해 볼 부분이에요. 이 비교는 검토 점수에 반영되지 않고,
                                기획서의 숫자와 상권 데이터가 얼마나 맞는지 참고로 보여 드려요.
                                <br />
                                숫자 항목은 상권 평균과 ±20% 이내면 일치, ±50%를 넘으면 큰 차이로 표시해요.
                            </p>
                        </div>
                    </>
                )}
            </div>

            {/* 확인해 볼 차이 (큰 차이 → 차이 → 기획서에 없음, 최대 5개) */}
            {checks.length > 0 && (
                <aside className="flex-1 min-w-[420px]">
                    <h3 className="text-[24px] font-bold text-[#111]">확인해 볼 차이</h3>
                    <ol className="mt-[30px]">
                        {checks.map((h, i) => (
                            <li key={h.key} className="flex gap-[11px] border-b border-[#e8edf4] py-[24px] first:pt-0">
                                <span
                                    className={`flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold text-white ${
                                        h.verdict === "BIG_DIFF" ? "bg-[#c2410c]" : h.verdict === "DIFF" ? "bg-[#ea8a4a]" : "bg-[#8a94a6]"
                                    }`}
                                >
                                    {i + 1}
                                </span>
                                <div>
                                    <p className="text-[20px] font-bold leading-[30px] text-[#111]">{h.title}</p>
                                    <p className="mt-[4px] text-[16px] leading-[1.5] text-[#6b6b6b]">{h.fix}</p>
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
