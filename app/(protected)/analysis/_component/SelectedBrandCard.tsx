type SelectedBrandCardProps = {
    brandName: string;
    category: string;
    onRemove?: () => void;
};

export default function SelectedBrandCard({
    brandName,
    category,
    onRemove,
}: SelectedBrandCardProps) {
    return (
        <section className="w-full rounded-2xl bg-sub-50 px-[30px] py-[30px] font-ibm">
        <p className="text-[18px] font-semibold text-sub-700">
            선택한 브랜드
        </p>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[26px] font-bold text-ink-900">
                {brandName}
            </h2>
            {onRemove && (
            <button
                type="button"
                onClick={onRemove}
                className="text-[19px] font-semibold text-ink-800 underline"
            >
                삭제
            </button>
            )}
        </div>

        <p className="mt-1 text-[18px] text-ink-400">
            {category}
        </p>
    </section>
    );
}
