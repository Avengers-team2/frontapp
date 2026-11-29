type AnalysisSummaryRowProps = {
    index: number;
    open: boolean;
    title: string;
    detail: string;
    done: number;
    total: number;
    canRemove: boolean;
    onOpen: () => void;
    onRemove: () => void;
};

export default function AnalysisSummaryRow({ index, open, title, detail, done, total, canRemove, onOpen, onRemove }: AnalysisSummaryRowProps) {
    const complete = done === total;

    return (
        <div
            className={`flex items-center gap-4 rounded-2xl border px-6 py-5 transition-colors ${
                open ? "border-sub bg-sub-50" : "border-line bg-white hover:border-main/40"
            }`}
        >
            <button
                type="button"
                aria-expanded={open}
                onClick={onOpen}
                className="flex min-w-0 flex-1 items-center gap-4 text-left"
            >
                <span className={`text-[14px] transition-transform ${open ? "rotate-90 text-sub" : "text-ink-400"}`}>▶</span>
                <span className="shrink-0 text-[20px] font-bold text-ink-900">분석 {index + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[16px] text-ink-600">
                    {title}
                    {detail && <span className="text-ink-400"> · {detail}</span>}
                </span>
                <span
                    className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${
                        complete ? "bg-main text-white" : "bg-line-light text-ink-600"
                    }`}
                >
                    {complete ? "입력 완료" : `작성 중 ${done}/${total}`}
                </span>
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
    );
}
