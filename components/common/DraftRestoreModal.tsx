"use client"

interface DraftRestoreModalProps {
    onContinue: () => void; // 이어서 작성 → 저장된 내용 다시 채우기
    onNew: () => void;      // 새로 작성 → 저장된 내용 지우고 빈 칸으로
}

// "작성 중인 내용이 있어요. 이어서 할까요?" 팝업 (상권분석 입력 · 게시글 글쓰기 공용)
// 바깥을 눌러도 닫히지 않음 (둘 중 하나를 골라야 함)
export default function DraftRestoreModal({onContinue, onNew}: DraftRestoreModalProps) {
    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50">
            <div className="w-130 rounded-[28px] bg-white p-9">
                <h2 className="text-[28px] font-bold leading-[1.4] text-ink-900">작성 중인 내용이 있어요</h2>
                <p className="mt-3 text-[17px] leading-[1.6] text-ink-800">
                    이전에 작성하던 내용을 이어서 작성할까요? 새로 작성하면 저장된 내용은 지워져요.
                </p>

                <div className="mt-9 flex justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onNew}
                        className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                    >
                        새로 작성
                    </button>
                    <button
                        type="button"
                        onClick={onContinue}
                        className="flex h-12 items-center rounded-full bg-main-dark px-6.5 text-lg font-bold text-white"
                    >
                        이어서 작성
                    </button>
                </div>
            </div>
        </div>
    );
}
