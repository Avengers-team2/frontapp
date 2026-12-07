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

// failed: 검토가 실패함 / auth: 로그인 필요 / notfound: 없거나 내 요청이 아님 / notready: 아직 끝나지 않음
// network: 서버에 닿지 못함 / server: 서버 오류
export type ErrorKind = "failed" | "auth" | "notfound" | "notready" | "network" | "server";

const KIND_TEXT: Record<Exclude<ErrorKind, "failed">, { title: string; message: string }> = {
    auth: { title: "로그인이 필요해요", message: "로그인이 풀렸어요. 다시 로그인한 뒤 결과를 확인해 주세요." },
    notfound: { title: "검토 결과를 찾을 수 없어요", message: "삭제되었거나 내 검토 요청이 아니에요. 마이페이지에서 확인하거나 다시 업로드해 주세요." },
    notready: { title: "아직 검토가 끝나지 않았어요", message: "조금 뒤에 다시 확인해 주세요. 마이페이지에서도 진행 상태를 볼 수 있어요." },
    network: { title: "서버에 연결하지 못했어요", message: "네트워크 연결을 확인한 뒤 다시 불러와 주세요." },
    server: { title: "결과를 불러오지 못했어요", message: "서버에 문제가 생겼어요. 잠시 후 다시 불러와 주세요." },
};

type Props = {
    jobId?: number | null;
    kind?: ErrorKind;
    onReload?: () => void;
};

export default function ReportError({ jobId, kind = "failed", onReload }: Props) {
    const router = useRouter();
    const [moving, setMoving] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // 백엔드가 저장한 실패 이유를 불러온다 (못 불러오면 기존 문구를 그대로 쓴다)
    useEffect(() => {
        if (!jobId || kind !== "failed") return; // 실패 이유는 검토가 실패한 경우에만 불러온다
        let alive = true;
        getReportJob(jobId)
            .then((job) => alive && setErrorMessage(job.errorMessage))
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, [jobId, kind]);

    const isServerProblem = !errorMessage || SERVER_KEYWORDS.some((k) => errorMessage.includes(k));
    const other = kind === "failed" ? null : KIND_TEXT[kind];
    const title = other ? other.title : isServerProblem ? "AI 응답을 받지 못했어요" : "기획서를 검토하지 못했어요";
    const rawMessage = other ? other.message : errorMessage ?? "알수없는 오류가 발생했습니다. 다시 시도해주세요";
    // 문장이 끝나는 자리("…습니다." "…해요.")에서 줄을 나눈다. 예전에 저장된 한 줄짜리 메시지도 똑같이 나뉜다.
    const message = rawMessage.replace(/([다요]\.)\s+/g, "$1\n");
    const canReload = (kind === "network" || kind === "server" || kind === "notready") && !!onReload;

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
            <p className="relative left-1/2 mt-[20px] w-max max-w-[92vw] -translate-x-1/2 whitespace-pre-line break-keep text-center text-[19px] leading-[1.5] text-[#2b2b2b]">
                {message}
            </p>

            {kind === "failed" && (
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
            )}

            {kind === "auth" ? (
                <a
                    href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "/report-job")}`}
                    className="mt-[40px] inline-flex items-center justify-center w-[166px] h-[62px] rounded-full bg-[#13284a] text-[19px] font-bold text-white transition-colors hover:bg-[#1d3a66]"
                >
                    로그인하기
                </a>
            ) : canReload ? (
                <button
                    type="button"
                    onClick={onReload}
                    className="mt-[40px] inline-flex items-center justify-center w-[166px] h-[62px] rounded-full bg-[#13284a] text-[19px] font-bold text-white cursor-pointer transition-colors hover:bg-[#1d3a66]"
                >
                    다시 불러오기
                </button>
            ) : (
            <button
                type="button"
                onClick={handleReupload}
                disabled={moving}
                className="mt-[40px] inline-flex items-center justify-center w-[166px] h-[62px] rounded-full bg-[#13284a] text-[19px] font-bold text-white cursor-pointer transition-colors hover:bg-[#1d3a66] disabled:opacity-60 disabled:cursor-wait"
            >
                다시 업로드하기
            </button>
            )}
        </div>
    );
}