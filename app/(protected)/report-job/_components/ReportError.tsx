"use client"

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getReportJob, deleteReportJob } from "../_lib/reportJob";

const REASONS = [
    "사업계획서가 아닌 이미지나 문서를 올렸을 때",
    "이미지 글씨가 작거나 흐려서 읽을 수 없을 때",
    "AI 서비스 응답이 늦거나 일시적으로 연결되지 않을 때",
    "검토 중 네트워크 연결이 끊겼을 때",
];

// errorMessage에 이 말이 들어 있으면 파일이 아니라 서버 문제로 본다
const SERVER_KEYWORDS = ["AI 검토 사용량", "AI 서버", "AI 응답을 받지 못했습니다"];

type Props = {
    jobId?: number | null;
};

export default function ReportError({ jobId }: Props) {
    const router = useRouter();
    const [moving, setMoving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // 백엔드가 저장한 실패 이유를 불러온다 (못 불러오면 기존 문구를 그대로 쓴다)
    useEffect(() => {
        if (!jobId) return;
        let alive = true;
        getReportJob(jobId)
            .then((job) => alive && setErrorMessage(job.errorMessage))
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, [jobId]);

    const isServerProblem = !errorMessage || SERVER_KEYWORDS.some((k) => errorMessage.includes(k));
    const title = isServerProblem ? "AI 응답을 받지 못했어요" : "기획서를 검토하지 못했어요";

    // 실패한 요청은 지우고 업로드 화면을 처음 상태로 연다
    const handleReupload = async () => {
        if (moving) return;
        setMoving(true);
        if (jobId) {
            try {
                await deleteReportJob(jobId);
            } catch {
                // 지우지 못해도 업로드 화면으로는 보낸다
            }
        }
        router.replace("/report-job");
    };

    return (
        <div className="w-[720px] mx-auto pt-[191px] pb-[200px] text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h1 className="text-[45px] font-bold leading-[1.4] text-[#111]">{title}</h1>
            <p className="mt-[20px] text-[19px] leading-[1.5] text-[#2b2b2b]">
                {errorMessage ?? "알수없는 오류가 발생했습니다. 다시 시도해주세요"}
            </p>

            <div className="mt-[42px] p-[32px] rounded-[16px] bg-[#f7f9fb] text-left">
                <p className="text-[20px] font-semibold leading-[1.5] text-[#111]">이럴 때 생길 수 있어요</p>
                <ul className="mt-[7px] flex flex-col gap-[11px]">
                    {REASONS.map((reason) => (
                        <li key={reason} className="flex gap-[14px] text-[19px] leading-[1.5]">
                            <span className="font-semibold text-[#0b7468]">—</span>
                            <span className="text-[#2b2b2b]">{reason}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <button
                type="button"
                onClick={handleReupload}
                disabled={moving}
                className="mt-[40px] inline-flex items-center justify-center w-[166px] h-[62px] rounded-full bg-[#13284a] text-[19px] font-bold text-white cursor-pointer transition-colors hover:bg-[#1d3a66] disabled:opacity-60 disabled:cursor-wait"
            >
                다시 업로드하기
            </button>
        </div>
    );
}