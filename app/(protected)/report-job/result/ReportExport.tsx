"use client"

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, consumeNoticePending, deleteReportJob, loadAreaNotices } from "../_lib/reportJob";
import { countDiff, getReportResult, isWeak, type ReportResult } from "../_lib/reportExport";
import Reveal from "../_components/Reveal";
import ScoreGauge from "../_components/ScoreGauge";
import ScoreCards from "../_components/ScoreCards";
import ReportViewer from "../_components/ReportViewer";
import FixList from "../_components/FixList";
import FinanceCheckList from "../_components/FinanceCheckList";
import ImproveNotices from "../_components/ImproveNotices";
import NoticeModal from "../_components/modals/NoticeModal";
import ReportError, { type ErrorKind } from "../_components/ReportError";
import AreaFitCard from "../_components/AreaFitCard";
import PlanScoreCard from "../_components/PlanScoreCard";
import InsightBand from "../_components/InsightBand";
import AreaCompare from "../_components/AreaCompare";
import AreaCompareEmpty from "../_components/AreaCompareEmpty";

type Props = {
    jobId: number | null;
    failed?: boolean;
};

type Tab = "original" | "report" | "compare";

// 결과 조회 실패를 원인별로 나눈다 (검토 자체가 실패한 경우는 failed 로 따로 들어온다)
function resultErrorKind(e: unknown): ErrorKind {
    if (e instanceof ApiError) {
        if (e.status === 401) return "auth";
        if (e.status === 403 || e.status === 404) return "notfound";
        if (e.status === 409) return "notready";
        if (e.status === 0) return "network";
        return "server";
    }
    return "server";
}

export default function ReportExport({ jobId, failed = false }: Props) {
    const [state, setState] = useState<"loading" | "done" | "error">("loading");
    const [data, setData] = useState<ReportResult | null>(null);
    const [errorKind, setErrorKind] = useState<ErrorKind>("failed");
    const [reloadKey, setReloadKey] = useState(0); // 다시 불러오기
    const [tab, setTab] = useState<Tab>("report");
    const router = useRouter();
    const [showNotice, setShowNotice] = useState(false); // 안내 모달 (검토가 막 끝난 직후에만)
    const [cancelling, setCancelling] = useState(false);
    const [areaNotices, setAreaNotices] = useState<string[]>([]);
    const tabsRef = useRef<HTMLDivElement>(null);
    const rightPanelRef = useRef<HTMLDivElement>(null);

    // 탭 전환 시 오른쪽 패널 스크롤을 맨 위로
    useEffect(() => {
        rightPanelRef.current?.scrollTo({ top: 0 });
    }, [tab]);

    useEffect(() => {
        setAreaNotices(loadAreaNotices(jobId));
    }, [jobId]);

    useEffect(() => {
        if (failed) {
            setErrorKind("failed");
            setState("error");
            return;
        }
        if (jobId === null || Number.isNaN(jobId)) {
            setErrorKind("notfound");
            setState("error");
            return;
        }
        let alive = true;
        setState("loading");
        getReportResult(jobId)
            .then((res) => {
                if (!alive) return;
                setData(res);
                setShowNotice(consumeNoticePending(jobId) && res.notices.length > 0); // 표시는 한 번 읽으면 지워진다 (새로고침·기록에서 열기·뒤로 가기에는 없음)
                setState("done");
            })
            .catch((e) => {
                if (!alive) return;
                setErrorKind(resultErrorKind(e));
                setState("error");
            });
        return () => {
            alive = false;
        };
    }, [jobId, failed, reloadKey]);

    const weakItems = data ? data.items.filter((item) => isWeak(item.score)) : [];
    const linked = data?.linkedAnalysis ?? null;
    const diffCount = linked ? countDiff(data?.areaComparison ?? null) : 0;

    // 모달 버튼: 보완해서 다시 올리기(검토 기록은 남김) / 분석 취소(이 검토 건을 지우고 업로드 화면 처음 상태로)
    const reupload = () => {
        setShowNotice(false);
        router.push("/report-job");
    };
    const cancelAnalysis = async () => {
        if (cancelling) return;
        setCancelling(true);
        try {
            if (jobId !== null) await deleteReportJob(jobId);
        } catch {
            // 지우지 못해도 화면 이동은 한다 (검토 기록에는 남아 있을 수 있음)
        }
        setShowNotice(false);
        router.push("/report-job?reset=1");
    };

    // 인사이트 띠 → 상권 분석 비교 탭으로 이동 + 스크롤
    const openCompare = () => {
        setTab("compare");
        tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        // pt: 헤더 높이 (업로드 화면과 동일)
        <div className="pt-[96px] overflow-x-clip">
            <section className="pb-[160px]">
                {state === "error" && <ReportError jobId={jobId} kind={errorKind} onReload={() => setReloadKey((k) => k + 1)} />}

                {state === "loading" && (
                    <div className="flex flex-col items-center justify-center h-[800px]">
                        <span className="w-[40px] h-[40px] rounded-full border-[3px] border-[#2bb3a3]/20 border-t-[#2bb3a3] animate-spin" />
                        <p className="mt-[20px] text-[19px] text-[#6b6b6b]">검토 결과를 불러오고 있어요</p>
                    </div>
                )}

                {state === "done" && data && (
                    <div className={`w-full max-w-[1440px] mx-auto px-[40px] pt-[109px] pb-[258px] ${tab !== "compare" ? "lg:pb-[24px]" : ""}`}>
                        {/* 페이지 제목 */}
                        <Reveal>
                            <h1 className="text-center text-[48px] font-bold leading-[1.3] text-[#111]">기획서 검토 결과</h1>
                            <p className="mt-[19px] text-center text-[19px] leading-[1.5] text-[#6b6b6b]">
                                AI 심사위원 관점으로 {data.items.length}개 항목을 평가했어요.
                            </p>
                        </Reveal>
                        <div className="mt-[101px] h-[1.2px] bg-[#e6ebf1]" />

                        {/* 분석 완료 */}
                        <Reveal delay={200} className="mt-[45px] text-center">
                            <p className="text-[36px] font-bold text-[#1a3b71]">[{data.fileName}]</p>
                            <p className="mt-[25px] text-[48px] font-bold text-[#1a3b71]">분석 완료 !</p>
                            <p className="mt-[38px] text-[19px] text-[#6b6b6b]">
                                {data.items.length}개 항목 · 항목별 100점 기준
                            </p>
                        </Reveal>

                        {/* 상권 연결 안내 (없으면 렌더하지 않음) */}
                        {areaNotices.length > 0 && (
                            <div className="mt-[60px] flex items-start gap-[12px] rounded-[14px] border border-[#cfeee8] bg-[#f0f8f7] px-[20px] py-[14px]">
                                <svg
                                    className="mt-[2px] h-[24px] w-[24px] shrink-0 text-[#2bb3a3]"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                    <circle cx="12" cy="10" r="3" />
                                </svg>
                                <div className="text-[15px] leading-[24px] text-[#0b5e55]">
                                    {areaNotices.map((n, i) => (
                                        <p key={i}>{n}</p>
                                    ))}
                                </div>
                            </div>
                        )}

                        {linked ? (
                            <>
                                {/* 상권 적합도 | 기획서 완성도 */}
                                <div className={`grid grid-cols-2 gap-[32px] ${areaNotices.length > 0 ? "mt-[40px]" : "mt-[94px]"}`}>
                                    <AreaFitCard analysis={linked} />
                                    <PlanScoreCard data={data} />
                                </div>
                                {data.areaComparison?.insight && (
                                    <Reveal delay={300} className="mt-[28px]">
                                        <InsightBand
                                            title={data.areaComparison.insight.title}
                                            text={data.areaComparison.insight.text}
                                            onOpenCompare={openCompare}
                                        />
                                    </Reveal>
                                )}
                            </>
                        ) : (
                            <>
                                {/* 종합 점수 게이지 (화면에 들어오면 스스로 떠오름) */}
                                <div className={areaNotices.length > 0 ? "mt-[40px]" : "mt-[94px]"}>
                                    <ScoreGauge score={data.total} grade={data.totalGrade} />
                                </div>

                                {/* 보완할 항목 안내 */}
                                <Reveal delay={300} className="mt-[-5px] flex items-center justify-center gap-[16px]">
                                    {weakItems.length > 0 ? (
                                        <>
                                            <span className="h-[44px] px-[20px] flex items-center rounded-full bg-[#fff4df] text-[18px] font-bold text-[#b9770e]">
                                                보완할 항목 {weakItems.length}개
                                            </span>
                                            <span className="text-[18px] text-[#5b6577]">
                                                {weakItems.map((item) => item.name).join(", ")}을 먼저 보완해 보세요.
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="h-[44px] px-[20px] flex items-center rounded-full bg-[#e6f8f5] text-[18px] font-bold text-[#0b7468]">
                                                보완할 항목 없음
                                            </span>
                                            <span className="text-[18px] text-[#5b6577]">모든 항목이 기준 점수를 넘었어요.</span>
                                        </>
                                    )}
                                </Reveal>

                                {/* 항목별 점수 카드 (화면에 들어오면 하나씩 떠오름) */}
                                <div className="mt-[36px]">
                                    <ScoreCards items={data.items} />
                                </div>
                            </>
                        )}

                        {/* 보완하면 좋은 내용 (점수 영역 바로 아래, 0건이면 렌더하지 않음) */}
                        <ImproveNotices notices={data.notices} />
                        {showNotice && (
                            <NoticeModal
                                notices={data.notices}
                                busy={cancelling}
                                onCancel={cancelAnalysis}
                                onReupload={reupload}
                                onView={() => setShowNotice(false)}
                            />
                        )}

                        {/* 탭 + 보고서 + 보완할 점 */}
                        <Reveal className="mt-[160px]">
                            <div ref={tabsRef} className="flex scroll-mt-[120px] gap-[58px] border-b border-[#dde3ea]">
                                {[
                                    { key: "original" as Tab, label: "원본 기획서" },
                                    { key: "report" as Tab, label: "검토 보고서" },
                                    { key: "compare" as Tab, label: "상권 분석 비교" },
                                ].map((t) => (
                                    <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => setTab(t.key)}
                                        className={`relative pb-[14px] text-[18px] font-semibold cursor-pointer transition-colors ${
                                            tab === t.key ? "text-[#111]" : "text-[#6b6b6b] hover:text-[#111]"
                                        }`}
                                    >
                                        {t.label}
                                        {t.key === "compare" && diffCount > 0 && (
                                            <span className="ml-[8px] inline-flex h-[24px] min-w-[24px] items-center justify-center rounded-full bg-[#fff3e6] px-[6px] text-[13px] font-bold text-[#c2410c]">
                                                {diffCount}
                                            </span>
                                        )}
                                        <span
                                            className={`absolute left-0 right-0 bottom-[-2px] h-[3px] rounded-[2px] bg-[#13284a] transition-transform duration-300 origin-left ${
                                                tab === t.key ? "scale-x-100" : "scale-x-0"
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>

                            {tab === "compare" ? (
                                <div className="mt-[42px] lg:min-h-[880px]">
                                    {linked ? (
                                        <AreaCompare analysis={linked} comparison={data.areaComparison} />
                                    ) : (
                                        <AreaCompareEmpty />
                                    )}
                                </div>
                            ) : (
                                <div className="mt-[42px] flex flex-col gap-[40px] lg:flex-row lg:gap-[40px] lg:h-[calc(100vh-184px)] lg:min-h-[880px]">
                                    <ReportViewer data={data} tab={tab} />
                                    <div
                                        ref={rightPanelRef}
                                        data-lenis-prevent
                                        className="flex-1 min-w-0 lg:min-w-[420px] lg:h-full lg:overflow-y-auto lg:pr-[8px] thin-scroll"
                                    >
                                        <FixList
                                            fixes={data.fixes}
                                            noticeCount={data.notices.length}
                                            compareCount={diffCount}
                                            onOpenCompare={openCompare}
                                        />
                                        {tab === "report" && (
                                            <FinanceCheckList
                                                checks={data.financeChecks}
                                                empty={data.financeEmpty}
                                                checklist={data.financeChecklist}
                                                missingSummary={data.financeMissingSummary}
                                                fixes={data.fixes}
                                                notices={data.notices}
                                                fileType={data.fileType}
                                                onOpenOriginal={() => setTab("original")}
                                            />
                                        )}
                                    </div>
                                </div>
                            )}
                        </Reveal>
                    </div>
                )}
            </section>
        </div>
    );
}