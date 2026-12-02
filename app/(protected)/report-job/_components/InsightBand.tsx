"use client"

type Props = {
    title: string;
    text: string;
    onOpenCompare: () => void;
};

// 두 점수 아래 종합 인사이트 띠 (Figma Insight · 종합)
export default function InsightBand({ title, text, onOpenCompare }: Props) {
    return (
        <div className="flex h-[112px] items-center gap-[20px] rounded-[20px] bg-linear-to-r from-[#13284a] via-[#1d5466] via-60% to-[#1f7f78] px-[40px]">
            <span className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-white/10 text-[22px] font-bold text-[#5ef0dc]">
                !
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-[#5ef0dc]">두 결과를 함께 보면</p>
                <p className="mt-[4px] truncate text-[20px] font-bold text-white" title={title}>
                    {title}
                </p>
                {text && <p className="mt-[4px] truncate text-[14px] text-white/70">{text}</p>}
            </div>
            <button
                type="button"
                onClick={onOpenCompare}
                className="h-[48px] shrink-0 cursor-pointer rounded-full border border-white/50 bg-white/10 px-[38px] text-[15px] font-bold text-white transition-colors hover:bg-white/20"
            >
                상권 비교 보기 →
            </button>
        </div>
    );
}
