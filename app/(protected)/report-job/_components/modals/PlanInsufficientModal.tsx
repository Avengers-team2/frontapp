import ModalShell from "./ModalShell";
import type { PlanInsufficient } from "../../_lib/reportJob";

type Props = {
    data: PlanInsufficient;
    onClose: () => void; // 기획서 보완하기
    onForce: () => void; // 그래도 분석 시작
};

export default function PlanInsufficientModal({ data, onClose, onForce }: Props) {
    return (
        <ModalShell onClose={onClose}>
            <div className="w-[540px] p-[36px] rounded-[18px] bg-white shadow-[0_30px_80px_rgba(7,16,31,0.3)]">
                <p className="text-[26px] font-bold leading-[1.5] text-[#111]">기획서 내용이 부족해요</p>
                <p className="mt-[12px] text-[16px] leading-[1.5] text-[#6b6b6b]">
                    상권 분석 없이 기획서만 검토하려면 아래 항목이 충분히 적혀 있어야 해요.
                    <br />
                    이대로 검토하면 점수와 피드백이 정확하지 않을 수 있어요.
                </p>

                <div className="mt-[18px] rounded-[12px] bg-[#f7f9fc] p-[18px] text-[14px] leading-[1.6]">
                    {data.items.map((item, i) => (
                        <div key={item.key || i} className={`flex items-center justify-between gap-[10px] ${i > 0 ? "mt-[6px]" : ""}`}>
                            <span className={item.enough ? "text-[#6b6b6b]" : "font-semibold text-[#b7791f]"}>{item.label}</span>
                            {item.enough ? (
                                <span className="text-[14px] font-semibold text-[#0b7468]">충분</span>
                            ) : (
                                <span className="rounded-full bg-[#fdf3dc] px-[6px] text-[13px] font-semibold leading-[16px] text-[#b7791f]">
                                    부족
                                </span>
                            )}
                        </div>
                    ))}
                </div>
                {data.financeNote && <p className="mt-[10px] text-[13px] leading-[1.5] text-[#8a94a6]">{data.financeNote}</p>}

                <div className="mt-[30px] flex justify-end gap-[10px]">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-[50px] px-[22px] rounded-[10px] border border-[#e3e8ef] bg-white shadow-[0_4px_14px_rgba(11,27,51,0.05)] text-[14px] font-semibold text-[#3a4456] cursor-pointer transition-colors hover:bg-[#f7f9fc]"
                    >
                        기획서 보완하기
                    </button>
                    <button
                        type="button"
                        onClick={onForce}
                        className="h-[50px] px-[24px] rounded-full bg-[#13284a] text-[16px] font-bold text-white cursor-pointer transition-colors hover:bg-[#1d3a66]"
                    >
                        그대로 분석하기
                    </button>
                </div>
            </div>
        </ModalShell>
    );
}
