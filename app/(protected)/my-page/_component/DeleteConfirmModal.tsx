"use client"

interface DeleteConfirmModalProps {
    isPending?: boolean;
    title?: string; // 팝업 문구 (없으면 "삭제하시겠습니까?")
    cancelLabel?: string;  // 왼쪽 버튼 문구 (없으면 "취소")
    confirmLabel?: string; // 오른쪽 버튼 문구 (없으면 "삭제")
    onCancel: () => void;
    onConfirm: () => void;
}

// 삭제 확인 팝업 (취소 / 삭제) — 회원 탈퇴 팝업과 같은 디자인
export default function DeleteConfirmModal({ isPending = false, title = "삭제하시겠습니까?", cancelLabel = "취소", confirmLabel = "삭제", onCancel, onConfirm }: DeleteConfirmModalProps) {
    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50" onClick={onCancel}>
            <div className="w-130 rounded-[28px] bg-white p-9" onClick={(e) => e.stopPropagation()}>
                <h2 className="text-[28px] font-bold leading-[1.4] text-ink-900">{title}</h2>

                <div className="mt-9 flex justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isPending}
                        className="flex h-12 items-center rounded-full border border-danger bg-white px-6.5 text-lg font-bold text-danger shadow-[0px_6px_16px_0px_rgba(229,72,77,0.25)] transition-colors enabled:hover:bg-danger enabled:hover:text-white disabled:opacity-40"
                    >
                        {isPending ? `${confirmLabel} 중...` : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
