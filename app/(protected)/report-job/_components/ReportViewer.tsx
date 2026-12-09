"use client";

import { useEffect, useRef, useState } from "react";
import type { ReportResult } from "../_lib/reportExport";
import { ApiError, getReportExportUrl, getReportOriginalBuffer } from "../_lib/reportJob";
import Image from "next/image";

type Props = {
    data: ReportResult;
    tab: "original" | "report";
};

// DOCX 원본 미리보기: 브라우저에서 docx-preview 로 HTML 로 그린다 (클라이언트 전용이라 동적 import)
function DocxPreview({ jobId }: { jobId: number }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [status, setStatus] = useState<"loading" | "done" | "error">("loading");

    useEffect(() => {
        const controller = new AbortController();
        const container = containerRef.current;
        (async () => {
            try {
                const buffer = await getReportOriginalBuffer(jobId, controller.signal);
                const { renderAsync } = await import("docx-preview");
                if (controller.signal.aborted || !container) return;
                container.innerHTML = "";
                await renderAsync(buffer, container, undefined, { inWrapper: true, ignoreWidth: false, breakPages: true });
                if (!controller.signal.aborted) setStatus("done");
            } catch {
                if (!controller.signal.aborted) setStatus("error");
            }
        })();
        return () => controller.abort();
    }, [jobId]);

    return (
        <div key="original" className="relative w-full max-w-[768px] h-full mx-auto bg-[#f3f5f8] overflow-auto">
            <style>{`
                .docx-preview-box .docx-wrapper { background: #f3f5f8 !important; padding: 0 !important; gap: 16px; }
                .docx-preview-box .docx-wrapper > section.docx { background: #fff; margin: 0 auto !important; box-shadow: none; }
            `}</style>
            <div ref={containerRef} className={`docx-preview-box ${status === "done" ? "" : "invisible"}`} />
            {status === "loading" && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-[40px] h-[40px] rounded-full border-[3px] border-[#2bb3a3]/20 border-t-[#2bb3a3] animate-spin" />
                </div>
            )}
            {status === "error" && (
                <div className="absolute inset-0 flex items-center justify-center bg-white px-[40px] text-center text-[19px] text-[#6b6b6b]">
                    DOCX 미리보기를 불러오지 못했어요. 보고서 탭에서 결과를 확인해 주세요.
                </div>
            )}
        </div>
    );
}

export default function ReportViewer({ data, tab }: Props) {
    const [downloading, setDownloading] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [imgFailed, setImgFailed] = useState(false); // 원본 이미지 불러오기 실패 여부
    const paperRef = useRef<HTMLDivElement>(null);
    // 탭 전환 시 왼쪽 종이 영역 스크롤도 맨 위로
    useEffect(() => {
        paperRef.current?.scrollTo({ top: 0 });
    }, [tab]);
    const isImage = ["png", "jpg", "jpeg"].includes(data.fileType);
    const isOriginal = tab === "original";
    // 검토 보고서 탭: 실제 보고서 PDF 미리보기 주소가 있으면 내려받는 PDF 그대로 보여 준다
    const reportPdfSrc = data.pdf.previewUrl ? `${data.pdf.previewUrl}#toolbar=0&navpanes=0&view=FitH` : null;
    const showFrame = isOriginal || !!reportPdfSrc;
    // PDF 일 때만 브라우저 뷰어 옵션(도구 막대 숨김, 가로 맞춤)을 붙인다
    const pdfSrc =
        data.originalUrl && data.fileType === "pdf" && !data.originalUrl.includes("#")
            ? `${data.originalUrl}#toolbar=0&navpanes=0&view=FitH`
            : data.originalUrl;
    const gradeBadge =
        data.totalGrade === "우수"
            ? "bg-[#e6f7f4] text-[#0b7468]"
            : data.totalGrade === "보통"
              ? "bg-[#fff3e0] text-[#a2610f]"
              : data.totalGrade === "미흡" || data.totalGrade === "매우 미흡"
                ? "bg-[#fdecea] text-[#c2412a]"
                : "bg-[#eef1f5] text-[#3a4456]";

    const showToast = (message: string) => {
        setToast(message);
        setTimeout(() => setToast(null), 2500);
    };

    // 백엔드에서 S3 임시 다운로드 주소를 받아 바로 내려받기
    const handleDownload = async () => {
        if (downloading) return;
        setDownloading(true);
        try {
            const { downloadUrl } = await getReportExportUrl(data.jobId);
            // S3 주소가 "첨부파일로 받기"로 설정돼 있어서 이동하면 페이지는 그대로 두고 파일만 내려받아져요
            window.location.href = downloadUrl;
            showToast("✓ 검토 보고서를 내려받았어요");
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                alert("로그인이 필요해요. 로그인 후 다시 시도해 주세요.");
            } else {
                alert(e instanceof Error ? e.message : "보고서를 내려받지 못했어요. 잠시 후 다시 시도해 주세요.");
            }
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="w-full min-w-0 lg:w-[885px] lg:shrink-0 lg:h-full lg:flex lg:flex-col">
            {/* 다운로드 완료 토스트 */}
            {toast && (
                <div className="fixed top-[120px] left-1/2 -translate-x-1/2 z-[100] px-[28px] py-[16px] rounded-full bg-[#13284a] text-[16px] font-semibold text-white shadow-lg animate-in fade-in duration-300">
                    {toast}
                </div>
            )}
            {/* 상단 파일 바 */}
            <div className="flex items-center justify-between h-[88px] shrink-0 pl-[19px] pr-[50px] border-[1.2px] border-[#cfcfcf] bg-white">
                <div>
                    <p className="text-[19px] font-semibold leading-[1.5] text-[#111]">
                        {tab === "report" ? data.pdf.fileName : data.fileName}
                    </p>
                    <p className="text-[18px] leading-[1.5] text-[#6b6b6b]">
                        {tab === "report"
                            ? ["PDF", data.pdf.pages ? `${data.pdf.pages}쪽` : null, data.pdf.size || null].filter(Boolean).join(" · ")
                            : "원본 기획서"}
                    </p>
                </div>
                {tab === "report" && (
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={downloading}
                        className="group disabled:opacity-60 disabled:cursor-wait flex items-center justify-center gap-[8px] h-[56px] px-[26px] rounded-full bg-[#13284a] text-[16px] font-semibold text-white cursor-pointer transition-colors hover:bg-[#1d3a66] active:scale-[0.97]"
                    >
                        {downloading ? "준비 중..." : "PDF 내려받기"}
                        <Image
                            src="/assets/icons/pdf_arrow_icon.svg"
                            alt=""
                            width={18}
                            height={18}
                            unoptimized
                            className="transition-transform duration-300 group-hover:translate-y-[2px]"
                        />
                    </button>
                )}
            </div>

            {/* 종이 영역 */}
            <div
                ref={paperRef}
                data-lenis-prevent
                className={`${showFrame ? "h-[640px]" : "min-h-[1022px]"} lg:h-auto lg:min-h-0 lg:flex-1 lg:overflow-y-auto thin-scroll ${showFrame ? "pt-[24px] pb-[24px]" : "pt-[66px] pb-[76px]"} border-[1.2px] border-t-0 border-[#cfcfcf] bg-[#f5f5f5]`}
            >
                {tab === "report" && reportPdfSrc ? (
                    <iframe
                        key="report-pdf"
                        src={reportPdfSrc}
                        title="검토 보고서"
                        className="block w-full max-w-[768px] h-full mx-auto bg-white"
                    />
                ) : tab === "report" ? (
                    <article key="report" className="w-full max-w-[768px] mx-auto p-[48px] bg-white animate-in fade-in duration-500">
                        <p className="text-[17px] leading-[1.5] text-[#6b6b6b]">StartFit 기획서 AI 검토 보고서</p>
                        <h2 className="mt-[9px] text-[29px] font-bold leading-[1.4] text-[#111]">{data.title}</h2>
                        <p className="mt-[10px] text-[17px] leading-[1.5] text-[#6b6b6b]">
                            검토일 {data.reviewedAt} · {data.items.length}개 항목 · 항목별 100점 기준
                        </p>
                        <div className="mt-[18px] flex items-baseline gap-[10px]">
                            <span className="text-[17px] text-[#6b6b6b]">종합</span>
                            <span className="text-[34px] font-bold text-[#13284a] tabular-nums">
                                {data.total}
                                <span className="ml-[6px] text-[17px] font-normal text-[#6b6b6b]">/ 100</span>
                            </span>
                            {data.totalGrade && (
                                <span className={`flex h-[28px] items-center self-center rounded-full px-[12px] text-[14px] font-bold ${gradeBadge}`}>
                                    {data.totalGrade}
                                </span>
                            )}
                        </div>

                        <h3 className="mt-[26px] text-[20px] font-bold leading-[1.5] text-[#111]">1. 종합 의견</h3>
                        <p className="mt-[7px] text-[19px] leading-[1.7] text-[#2b2b2b]">{data.summary}</p>

                        <h3 className="mt-[34px] text-[20px] font-bold leading-[1.5] text-[#111]">2. 항목별 점수</h3>
                        <ul className="mt-[10px] border-b-[1.2px] border-[#e3e3e3]">
                            {data.items.map((item) => (
                                <li
                                    key={item.name}
                                    className="flex items-center justify-between h-[48px] border-t-[1.2px] border-[#e3e3e3] text-[18px] leading-[1.5]"
                                >
                                    <span className="text-[#2b2b2b]">{item.name}</span>
                                    <span className="font-semibold text-[#111]">
                                        {item.grade} · {item.score} / 100
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <h3 className="mt-[32px] text-[20px] font-bold leading-[1.5] text-[#111]">3. 보완할 점</h3>
                        <ul className="mt-[7px]">
                            {data.fixes.map((fix, i) => (
                                <li key={`${i}-${fix.item}`} className="mt-[10px] first:mt-0">
                                    <p className="text-[19px] font-bold leading-[1.7] text-[#2b2b2b]">{fix.item}</p>
                                    <p className="text-[17px] leading-[1.7] text-[#4b5563]">{fix.text}</p>
                                </li>
                            ))}
                        </ul>

                        {data.finalOpinion && (
                            <>
                                <h3 className="mt-[34px] text-[20px] font-bold leading-[1.5] text-[#111]">4. 최종 의견</h3>
                                <p className="mt-[7px] whitespace-pre-line text-[19px] leading-[1.7] text-[#2b2b2b] break-keep [overflow-wrap:anywhere]">
                                    {data.finalOpinion}
                                </p>
                            </>
                        )}
                    </article>
                ) : data.fileType === "docx" ? (
                    <DocxPreview key={`docx-${data.jobId}`} jobId={data.jobId} />
                ) : data.originalUrl && isImage ? (
                    imgFailed ? (
                        <div
                            key="original"
                            className="flex items-center justify-center w-full max-w-[768px] h-full mx-auto bg-white text-[19px] text-[#6b6b6b]"
                        >
                            이미지를 불러오지 못했어요
                        </div>
                    ) : (
                        <div key="original" className="w-full max-w-[768px] h-full mx-auto bg-white overflow-y-auto">
                            {/* 서명된 임시 주소(S3)라 next/image 최적화 대상이 아니어서 일반 img 사용 */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={data.originalUrl}
                                alt="원본 기획서"
                                onError={() => setImgFailed(true)}
                                className="block w-full max-w-[768px] h-auto object-contain"
                            />
                        </div>
                    )
                ) : data.originalUrl ? (
                    <iframe
                        key="original"
                        src={pdfSrc ?? undefined}
                        title="원본 기획서"
                        className="block w-full max-w-[768px] h-full mx-auto bg-white"
                    />
                ) : (
                    <div
                        key="original"
                        className="flex items-center justify-center w-full max-w-[768px] h-full mx-auto bg-white px-[40px] text-center text-[19px] text-[#6b6b6b] animate-in fade-in duration-500"
                    >
                        원본 기획서 미리보기를 불러오지 못했어요.
                    </div>
                )}
            </div>
        </div>
    );
}