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
    bodyVisible?: boolean; // 요약 내용을 펼칠지 (기본: 접힌 줄이면 보임, 열린 헤더면 숨김)
};

export default function AnalysisSummaryRow({ index, open, lines, done, total, canRemove, onOpen, onRemove, bodyVisible }: AnalysisSummaryRowProps) {
    const complete = done === total;
    const showBody = bodyVisible ?? !open;
    return (
        <div className="rounded-2xl bg-surface px-5">
            <div className="flex items-center gap-4 py-5">
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={onOpen}
                    className="flex min-w-0 flex-1 items-center gap-4 text-left"
                >
                    <span
                        aria-hidden
                        className={`flex size-5 items-center justify-center transition-transform duration-200 ease-in-out ${open ? "rotate-90 text-sub" : "text-ink-400"}`}
                    >
                        <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                            <path d="M1 1.5v11a1 1 0 0 0 1.5.86l9-5.5a1 1 0 0 0 0-1.72l-9-5.5A1 1 0 0 0 1 1.5Z" />
                        </svg>
                    </span>
                    <span className="text-[22px] font-bold text-ink-900">분석 {index + 1}</span>
                    {!open && (
                        <span
                            className={`shrink-0 rounded-full px-3 py-1 text-[14px] font-medium ${
                                complete ? "bg-main text-white" : "bg-line-light text-ink-600"
                            }`}
                        >
                            {complete ? "입력 완료" : `작성 중 ${done}/${total}`}
                        </span>
                    )}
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

            {/* 요약은 처음부터 자리를 차지한 채로 두고, 펼칠 때만 세로로 접혀 들어간다 (데이터가 뒤늦게 생겨 크기가 튀지 않게) */}
            <div
                className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[400ms] motion-safe:ease-in-out ${
                    showBody ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
                aria-hidden={!showBody}
            >
                <div className="overflow-hidden">
                    <div>
                        <button type="button" tabIndex={showBody ? 0 : -1} onClick={onOpen} className="block w-full pb-6 pl-8 text-left">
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
            </div>
        </div>
    );
}
