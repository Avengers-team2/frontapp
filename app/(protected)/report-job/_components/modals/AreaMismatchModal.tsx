import ModalShell from "./ModalShell";
import type { AreaMismatch } from "../../_lib/reportJob";

type Props = {
    data: AreaMismatch;
    onClose: () => void; // 상권 다시 선택
    onForce: () => void; // 그래도 분석 시작
};

export default function AreaMismatchModal({ data, onClose, onForce }: Props) {
    const target =
        data.regionMismatch && data.industryMismatch ? "지역 · 업종" : data.industryMismatch ? "업종" : "지역";
    const desc = `업로드한 기획서의 ${target}이 연결한 상권 분석과 달라요.`;
    const rows = [
        { label: "지역", plan: data.planRegion, analysis: data.analysisRegion, diff: data.regionMismatch },
        { label: "업종", plan: data.planIndustry, analysis: data.analysisIndustry, diff: data.industryMismatch },
    ];

    return (
        <ModalShell onClose={onClose}>
            <div className="w-[540px] p-[36px] rounded-[18px] bg-white shadow-[0_30px_80px_rgba(7,16,31,0.3)]">
                <p className="text-[26px] font-bold leading-[1.5] text-[#111]">기획서와 연결한 상권이 달라요</p>
                <p className="mt-[12px] text-[16px] leading-[1.5] text-[#6b6b6b]">
                    {desc}
                    <br />
                    이대로 검토하면 결과가 정확하지 않을 수 있어요.
                </p>

                <div className="mt-[18px] rounded-[12px] bg-[#f7f9fc] p-[18px] text-[14px] leading-[1.6]">
                    <div className="grid grid-cols-[120px_1fr_1fr] gap-[10px] text-[13px] text-[#8a94a6]">
                        <span />
                        <span>기획서</span>
                        <span>연결한 분석</span>
                    </div>
                    {rows.map((row) => (
                        <div key={row.label} className="mt-[6px] grid grid-cols-[120px_1fr_1fr] gap-[10px]">
                            <div className="flex items-center gap-[6px] text-[#6b6b6b]">
                                {row.label}
                                {row.diff && (
                                    <span className="rounded-full bg-[#fdf3dc] px-[6px] text-[13px] font-semibold leading-[16px] text-[#b7791f]">
                                        다름
                                    </span>
                                )}
                            </div>
                            <div className={`font-semibold ${row.diff ? "text-[#b7791f]" : "text-[#111]"}`}>{row.plan}</div>
                            <div className="font-semibold text-[#111]">{row.analysis}</div>
                        </div>
                    ))}
                </div>

                <div className="mt-[30px] flex justify-end gap-[10px]">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-[50px] px-[22px] rounded-[10px] border border-[#e3e8ef] bg-white shadow-[0_4px_14px_rgba(11,27,51,0.05)] text-[14px] font-semibold text-[#3a4456] cursor-pointer transition-colors hover:bg-[#f7f9fc]"
                    >
                        상권 다시 선택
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
