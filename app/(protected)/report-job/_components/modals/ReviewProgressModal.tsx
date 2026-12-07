import ModalShell from "./ModalShell";
import type { ReportJobStatus } from "../../_lib/reportJob";
import { useEffect, useState } from "react";

type Props = {
    fileName: string;
    status: ReportJobStatus;
    isImage?: boolean;            // 이미지 파일이면 예상 시간 안내가 달라진다
    notice?: string | null;       // 상태 확인이 멈췄을 때 안내
    onRetryPoll?: () => void;     // 다시 확인하기
    onCancel: () => void;
};

// 백엔드 상태 → 지금 진행 중인 단계 번호
const CURRENT: Record<ReportJobStatus, number> = {
    PENDING: 0,
    FILE_CHECK: 0,
    AI_REVIEW: 1,
    SUMMARIZING: 2,
    COMPLETED: 3,
    FAILED: 0,
};

// 예상 소요 시간 안내. 이미지는 글자 인식(OCR) 때문에 PDF·DOCX보다 오래 걸린다
const ESTIMATE_TEXT = "보통 30초~1분 걸려요";
const ESTIMATE_IMAGE_TEXT = "이미지는 글자를 읽는 시간 때문에 보통 2~5분 걸려요";

// 오래 걸릴 때 경과 시간별 안내
function slowText(seconds: number): string | null {
    if (seconds >= 600) return "10분이 넘었어요. 문제가 생겼을 수 있어요. 화면을 닫고 마이페이지에서 상태를 확인하거나, 다시 업로드해 주세요.";
    if (seconds >= 300) return "5분 넘게 걸리고 있어요. 화면을 닫아도 분석은 계속되고, 마이페이지에서 결과를 볼 수 있어요.";
    if (seconds >= 180) return "3분이 넘었어요. 파일이 크거나 AI 서버가 붐비면 더 걸릴 수 있어요.";
    if (seconds >= 90) return "요청이 많아 조금 더 걸리고 있어요.";
    return null;
}

// 경과 시간 (컴포넌트 밖에 두어야 상태 조회 때마다 0초로 초기화되지 않는다)
function ElapsedTime({ running, isImage }: { running: boolean; isImage: boolean }) {
    const [seconds, setSeconds] = useState(0);

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(timer);
    }, [running]);

    const m = Math.floor(seconds / 60);
    const s = String(seconds % 60).padStart(2, "0");

    return (
        <p className="mt-[4px] text-[13px] leading-[1.5] text-[#8a94a6]">
            {slowText(seconds) ?? (isImage ? ESTIMATE_IMAGE_TEXT : ESTIMATE_TEXT)}
            <span className="ml-[6px] font-semibold text-[#0b7468] tabular-nums">경과 시간 {m}:{s}</span>
        </p>
    );
}

export default function ReviewProgressModal({ fileName, status, isImage = false, notice = null, onRetryPoll, onCancel }: Props) {
    const current = CURRENT[status];

    const steps = [
        {
            title: "파일 확인",
            wait: "",
            active: "파일 형식과 내용을 확인하고 있어요.",
            done: `${fileName}를 확인했어요.`,
            doneLabel: "확인됨",
        },
        {
            title: "AI 검토",
            wait: "파일 확인이 끝나면 시작해요.",
            active: "기획서 문단을 항목별로 나누고 재무 수치를 확인하고 있어요.",
            done: "AI 검토를 마쳤어요.",
            doneLabel: "완료",
        },
        {
            title: "검토 결과 정리",
            wait: "검토가 끝나면 결과를 보여드려요.",
            active: "검토 결과를 정리하고 있어요.",
            done: "정리가 끝났어요.",
            doneLabel: "완료",
        },
    ];

    return (
        <ModalShell>
        {/* 점 깜빡임 애니메이션 (이 모달 전용) */}
            <style>{`
                @keyframes report-dot-blink {
                    0%, 60%, 100% { opacity: 0.2; }
                    30% { opacity: 1; }
                }
            `}</style>
            <div className="w-[684px] p-[36px] pb-[48px] rounded-[18px] bg-white shadow-[0_30px_80px_rgba(7,16,31,0.3)]">
                {/* 상단 */}
                <div className="flex items-center gap-[22px]">
                    <div className="shrink-0 flex items-center justify-center w-[58px] h-[58px] rounded-[16px] bg-[#eaf8f6]">
                        <svg className="w-[28px] h-[28px] animate-spin" viewBox="0 0 36 36" fill="none">
                            <circle cx="18" cy="18" r="14" stroke="#0b7468" strokeOpacity="0.15" strokeWidth="3.5" />
                            <path d="M32 18a14 14 0 0 0-14-14" stroke="#0b7468" strokeWidth="3.5" strokeLinecap="round" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-[26px] font-bold leading-[1.5] text-[#111]">AI 검토 중이에요</p>
                        <p className="text-[16px] leading-[1.5] text-[#6b6b6b]">완료되면 검토 결과 화면으로 넘어가요.</p>
                        {/* 예상 소요 시간 · 경과 시간 */}
                        <ElapsedTime running={status !== "COMPLETED" && status !== "FAILED"} isImage={isImage} />
                    </div>
                </div>

                <div className="mt-[26px] h-[1.2px] bg-[#e6ebf1]" />

                <p className="mt-[22px] text-[14px] font-semibold leading-[1.5] text-[#6b6b6b]">검토 진행 단계</p>

                {/* 단계 목록 */}
                <ul className="mt-[10px]">
                    {steps.map((step, i) => {
                        const state = i < current ? "done" : i === current ? "active" : "wait";

                        return (
                            <li
                                key={step.title}
                                className={`flex items-center h-[82px] px-[18px] rounded-[10px] transition-colors duration-500 ${
                                    state === "active" ? "bg-[#eaf8f6]" : "border-t-[1.2px] border-[#e3e3e3]"
                                }`}
                            >
                                {/* 동그라미 */}
                                <span
                                    className={`shrink-0 flex items-center justify-center w-[34px] h-[34px] rounded-full text-[14px] font-bold transition-colors duration-500 ${
                                        state === "done"
                                            ? "bg-[#111] text-white"
                                            : state === "active"
                                                ? "border-2 border-[#0b7468] text-[#0b7468]"
                                                : "bg-[#f1f3f5] text-[#0b7468]"
                                    }`}
                                >
                                   {state === "done" ? (
                                         "✓"
                                ) : state === "active" ? (
                                    <span className="flex items-center gap-[2px]">
                                        <span className="w-[4px] h-[4px] rounded-full bg-current animate-[report-dot-blink_1.2s_linear_infinite]" style={{ animationDelay: "0s" }} />
                                        <span className="w-[4px] h-[4px] rounded-full bg-current animate-[report-dot-blink_1.2s_linear_infinite]" style={{ animationDelay: "-0.8s" }} />
                                        <span className="w-[4px] h-[4px] rounded-full bg-current animate-[report-dot-blink_1.2s_linear_infinite]" style={{ animationDelay: "-0.4s" }} />
                                    </span>
                                ) : (
                                    i + 1
                                )}
                                </span>

                                {/* 내용 */}
                                <div className="ml-[18px]">
                                    <p className="text-[16px] font-semibold leading-[1.5] text-[#111]">{step.title}</p>
                                    <p className="mt-[2px] text-[14px] leading-[1.5] text-[#6b6b6b]">{step[state] || step.active}</p>
                                </div>

                                {/* 상태 */}
                                <span
                                    className={`ml-auto text-[14px] font-semibold ${
                                        state === "active" ? "text-[#0b7468]" : "text-[#6b6b6b]"
                                    }`}
                                >
                                    {state === "done" ? step.doneLabel : state === "active" ? "진행 중" : "대기"}
                                </span>
                            </li>
                        );
                    })}
                </ul>

                {/* 상태 확인이 멈췄을 때 */}
                {notice && (
                    <div className="mt-[18px] rounded-[10px] bg-[#fff4df] px-[18px] py-[14px] text-[14px] leading-[1.5] text-[#8a5a0b]">
                        <p>{notice}</p>
                        {onRetryPoll && (
                            <button
                                type="button"
                                onClick={onRetryPoll}
                                className="mt-[8px] h-[32px] px-[14px] rounded-full bg-[#13284a] text-[13px] font-semibold text-white cursor-pointer hover:bg-[#1d3a66]"
                            >
                                다시 확인하기
                            </button>
                        )}
                    </div>
                )}

                {/* 화면 닫기 (분석은 서버에서 계속된다) */}
                <button
                    type="button"
                    onClick={onCancel}
                    className="block mx-auto mt-[18px] h-[30px] px-[14px] rounded-full border border-[#d5dae2] bg-transparent text-[13px] font-medium text-[#5b6b85] cursor-pointer transition-colors hover:border-[#13284a] hover:text-[#13284a] hover:bg-[#f4f6f9]"
                >
                    ← 화면 닫기 (분석은 계속돼요)
                </button>
            </div>
        </ModalShell>
    );
}