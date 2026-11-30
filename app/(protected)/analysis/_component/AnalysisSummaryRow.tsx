import { useEffect, useState } from "react";

type SummaryLine = { label: string; value: string };

type AnalysisSummaryRowProps = {
    index: number;
    open: boolean;
    lines: SummaryLine[];
    done: number;
    total: number;
    canRemove: boolean;
    onOpen: () => void;
    onRemove: () => void;
};

export default function AnalysisSummaryRow({ index, open, lines, done, total, canRemove, onOpen, onRemove }: AnalysisSummaryRowProps) {
    const complete = done === total;
    const [shown, setShown] = useState(false);
    const [arrowDown, setArrowDown] = useState(!open);

    useEffect(() => {
        setShown(false);
        setArrowDown(!open);
        let second = 0;
        const first = requestAnimationFrame(() => {
            second = requestAnimationFrame(() => {
                setShown(!open);
                setArrowDown(open);
            });
        });
        return () => {
            cancelAnimationFrame(first);
            cancelAnimationFrame(second);
        };
    }, [open]);

    return (
        <div className={`border-b-2 transition-colors ${open ? "border-sub" : "border-line hover:border-main/40"}`}>
            <div className="flex items-center gap-4 py-5">
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={onOpen}
                    className="flex min-w-0 flex-1 items-center gap-4 text-left"
                >
                    <span
                        aria-hidden
                        className={`flex size-5 items-center justify-center ${open ? "text-sub" : "text-ink-400"}`}
                        style={{ transform: `rotate(${arrowDown ? 90 : 0}deg)`, transition: "transform 300ms ease" }}
                    >
                        <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                            <path d="M1 1.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 1 1.5Z" />
                        </svg>
                    </span>
                    <span className="text-[22px] font-bold text-ink-900">분석 {index + 1}</span>
                    <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[14px] font-medium ${
                            complete ? "bg-main text-white" : "bg-line-light text-ink-600"
                        }`}
                    >
                        {complete ? "입력 완료" : `작성 중 ${done}/${total}`}
                    </span>
                    {open && <span className="text-[15px] text-ink-400">작성 중인 분석이에요 · 누르면 접혀요</span>}
                </button>
                {canRemove && (
                    <button
                        type="button"
                        aria-label={`분석 ${index + 1} 삭제`}
                        onClick={onRemove}
                        className="shrink-0 text-[15px] font-semibold text-ink-400 underline hover:text-danger"
                    >
                        삭제
                    </button>
                )}
            </div>

            {!open && (
                <div
                    className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-500 motion-safe:ease-out ${
                        shown ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                >
                    <div className="overflow-hidden">
                        <button type="button" onClick={onOpen} className="block w-full pb-6 pl-8 text-left">
                            <dl className="grid grid-cols-[160px_1fr] gap-x-6 gap-y-3">
                                {lines.map((line) => (
                                    <div key={line.label} className="contents">
                                        <dt className="text-[17px] font-semibold text-ink-800">{line.label}</dt>
                                        <dd className={`truncate text-[17px] ${line.value ? "text-ink-600" : "text-ink-300"}`}>
                                            {line.value || "미입력"}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <span className="mt-4 inline-block text-[15px] font-semibold text-main underline">펼쳐서 수정하기</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
