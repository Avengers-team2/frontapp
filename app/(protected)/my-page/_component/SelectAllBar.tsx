"use client"

interface SelectAllBarProps {
    checked: boolean;          // 지금 목록이 전부 선택됐는지
    selectedCount: number;     // 선택한 개수
    disabled?: boolean;        // 선택할 항목이 없을 때
    onToggleAll: () => void;   // 전체 선택 / 전체 해제
    onDeleteSelected: () => void;
}

// 목록 맨 위: 전체 선택 체크 + 선택 삭제 버튼 (내 분석·기획서 검토 공통)
export default function SelectAllBar({ checked, selectedCount, disabled = false, onToggleAll, onDeleteSelected }: SelectAllBarProps) {
    return (
        <div className="flex items-center justify-between border-b border-line-light py-4 pl-4.5 pr-7.5">
            <label className={`flex items-center gap-5 ${disabled ? "cursor-default opacity-40" : "cursor-pointer"}`}>
                <input type="checkbox" checked={checked} onChange={onToggleAll} disabled={disabled} className="sr-only" />
                {checked ? (
                    <span className="flex size-5.5 items-center justify-center rounded-md bg-main-dark text-sm font-bold text-white">✓</span>
                ) : (
                    <span className="size-5.5 rounded-md border-[1.5px] border-[#C9D2DC] bg-white" />
                )}
                <span className="text-lg font-medium text-ink-700">전체 선택</span>
            </label>
            <button
                type="button"
                onClick={onDeleteSelected}
                disabled={selectedCount === 0}
                className="flex h-10 items-center rounded-full border border-danger bg-white px-4 text-base font-semibold text-danger transition-colors enabled:hover:bg-danger enabled:hover:text-white disabled:border-line disabled:text-ink-300"
            >
                선택 삭제{selectedCount > 0 ? ` (${selectedCount})` : ""}
            </button>
        </div>
    );
}
