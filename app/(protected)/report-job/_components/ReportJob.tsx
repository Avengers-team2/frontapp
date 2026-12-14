"use client"

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getMySubscription, isPremium as checkPremium, SubscriptionError } from "../../subscription/_lib/subscription";
import {
    ApiError,
    MismatchError,
    InsufficientError,
    type AreaMismatch,
    type PlanInsufficient,
    validateFile,
    getExt,
    uploadReportFile,
    startReportJob,
    saveAreaNotices,
    markNoticePending,
    getReportJob,
    deleteReportJob,
    type ReportJob as Job,
    type ReportJobStatus,
} from "../_lib/reportJob";
import FileDropBox from "./FileDropBox";
import GridBeams from "./GridBeams";
import FileItem from "./FileItem";
import ReviewProgressModal from "./modals/ReviewProgressModal";
import PlanGuideModal from "./modals/PlanGuideModal";
import LoginRequiredModal from "./modals/LoginRequiredModals";
import PremiumModal from "./modals/PremiumModal";
import LiquidSubmitButton from "@/app/(protected)/analysis/_component/LiquidSubmitButton";
import useAuthStore from "@/stores/useAuthStore";
import AreaMismatchModal from "./modals/AreaMismatchModal";
import PlanInsufficientModal from "./modals/PlanInsufficientModal";
import AnalysisLinkWidget from "./AnalysisLinkWidget";
import { getMyAnalyses, type SavedAnalysis } from "../_lib/analysisLink";
import { deleteSavedAnalysesApi } from "@/app/(protected)/my-page/_lib/myAnalysis.api";

type ModalType = null | "progress" | "login" | "premium" | "guide";

type Props = {
    resumeJobId: number | null; // 다시 검토하기로 돌아온 경우
};

const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

// 진행 중인 검토 번호를 탭에 잠시 보관 → 분석 중 새로고침해도 진행 화면을 이어서 보여 준다
const ACTIVE_KEY = "startfit_active_report_job";
const saveActiveJob = (id: number) => {
    try { sessionStorage.setItem(ACTIVE_KEY, String(id)); } catch { /* 저장소를 못 쓰면 이어 보기만 생략 */ }
};
const clearActiveJob = () => {
    try { sessionStorage.removeItem(ACTIVE_KEY); } catch { /* 무시 */ }
};
const loadActiveJob = (): number | null => {
    try {
        const n = Number(sessionStorage.getItem(ACTIVE_KEY));
        return Number.isInteger(n) && n > 0 ? n : null;
    } catch {
        return null;
    }
};

// 상태 확인(폴링) 설정
const POLL_INTERVAL_MS = 2000;
const POLL_MAX_FAILS = 5;            // 연속 실패가 이만큼이면 멈추고 안내
const POLL_MAX_MS = 10 * 60 * 1000;  // 이 시간을 넘으면 멈추고 안내

// 업로드 실패 이유를 상태 코드별 문구로
const uploadErrorMessage = (e: unknown): string => {
    if (e instanceof ApiError) {
        if (e.status === 0) return e.message;
        if (e.status === 403) return "업로드 권한이 없어요. 구독 상태를 확인해 주세요.";
        if (e.status === 413) return "파일 용량이 너무 커요. 10MB 이하로 올려 주세요.";
        if (e.status === 415) return "지원하지 않는 파일 형식이에요. PDF, DOCX, PNG, JPG만 올릴 수 있어요.";
        if (e.status === 422) return "파일을 확인하지 못했어요. 다른 파일로 다시 시도해 주세요.";
        if (e.status >= 500) return "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
    }
    return "파일을 올리지 못했어요. 다시 시도해 주세요.";
};

export default function ReportJob({ resumeJobId }: Props) {
    const router = useRouter();

    // 팀 auth store의 로그인 상태. 저장된 값은 브라우저에서만 읽히므로
    // HeaderAuth처럼 mounted 이후에만 사용해 서버 렌더링과 어긋나지 않게 한다
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);
    const isLoggedIn = mounted && isAuthenticated;
    const [modal, setModal] = useState<ModalType>(null);
    // 구독 여부 (null = 확인 중)
    const [premium, setPremium] = useState<boolean | null>(null);

    // 구독 확인은 이 함수 하나만 쓴다 (마이페이지·결제와 같은 getMySubscription 결과)
    // canUpload와 handleStart 모두 이 결과를 사용한다
    // true = 구독 중, false = 구독 아님, null = 확인하지 못함 (네트워크·서버 오류. 구독 안내를 띄우면 안 된다)
    const refreshPremium = useCallback(async (): Promise<boolean | null> => {
        try {
            const { subscription } = await getMySubscription();
            const ok = checkPremium(subscription);
            setPremium(ok);
            return ok;
        } catch (e) {
            setPremium(null);
            if (e instanceof SubscriptionError && e.status === 401) setModal("login");
            return null;
        }
    }, []);

    // 로그인 시 확인, 결제 후 이 탭/페이지로 돌아올 때 다시 확인
    useEffect(() => {
        if (!isLoggedIn) {
            setPremium(null);
            return;
        }
        refreshPremium();
        const onShow = () => {
            if (document.visibilityState === "visible") refreshPremium();
        };
        document.addEventListener("visibilitychange", onShow);
        window.addEventListener("focus", onShow);
        return () => {
            document.removeEventListener("visibilitychange", onShow);
            window.removeEventListener("focus", onShow);
        };
    }, [isLoggedIn, refreshPremium]);

    // 구독이 확인되면 열려 있던 구독 안내 모달을 닫는다
    // (cacheComponents 때문에 결제 후 돌아와도 modal state가 그대로 살아 있다)
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- 외부(구독 상태) 변화에 맞춰 모달을 닫는다
        if (premium === true && modal === "premium") setModal(null);
    }, [premium, modal]);

    const [job, setJob] = useState<Job | null>(null);                                       // 서버에 올라간 요청
    const [pendingFile, setPendingFile] = useState<{ name: string; size: number } | null>(null); // 업로드 중 표시용
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState(false);
    const [uploadMessage, setUploadMessage] = useState<string | null>(null);
    const [pollNotice, setPollNotice] = useState<string | null>(null); // 상태 확인이 멈췄을 때 모달에 보여 줄 안내
    const [starting, setStarting] = useState(false);
    const [mismatch, setMismatch] = useState<AreaMismatch | null>(null);
    const [insufficient, setInsufficient] = useState<PlanInsufficient | null>(null);
    const [polling, setPolling] = useState(false);
    const [status, setStatus] = useState<ReportJobStatus>("PENDING");

    // 상권 분석 연결
    const [linkEnabled, setLinkEnabled] = useState(true);
    const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
    const [analysesLoading, setAnalysesLoading] = useState(true);
    const [linkedId, setLinkedId] = useState<number | null>(null);
    const [requestedMissing, setRequestedMissing] = useState(false); // ?analysis=id가 저장 목록에 없는 경우

    // 상권 분석 결과 화면의 "기획서 AI 분석에 연결하기"로 들어온 번호 (input_id)
    // cacheComponents 때문에 다시 들어와도 화면이 살아 있을 수 있어서, 값이 바뀌면 목록을 다시 불러온다
    const requestedParam = useSearchParams().get("analysis");
    useEffect(() => {
        if (!isLoggedIn) return;
        let cancelled = false;
        getMyAnalyses()
            .then((list) => {
                if (cancelled) return;
                setAnalyses(list);
                const requested = Number(requestedParam);
                // input_id 로 먼저 찾고, 못 찾으면 예전처럼 analysis_id 로도 한 번 비교
                const match = requested ? (list.find((x) => x.inputId === requested) ?? list.find((x) => x.id === requested)) : undefined;
                if (match) {
                    setLinkedId(match.id);
                    setLinkEnabled(true);
                    setRequestedMissing(false);
                } else if (requested) {
                    // 저장하지 않은 분석이면 자동 선택하지 않고 안내만 보여 준다
                    setRequestedMissing(true);
                } else {
                    setLinkedId((prev) => prev ?? list[0]?.id ?? null);
                }
                if (list.length === 0) setLinkEnabled(false);
            })
            .catch(() => {
                if (!cancelled) setLinkEnabled(false);
            })
            .finally(() => {
                if (!cancelled) setAnalysesLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isLoggedIn, requestedParam]);

    // 저장 목록에서 빼기 (분석 기록은 남고 '저장한 분석' 목록에서만 빠짐)
    const handleDeleteAnalysis = async (a: SavedAnalysis) => {
        if (!window.confirm(`'${a.title}'을(를) 저장한 분석 목록에서 뺄까요?\n분석 기록은 남아 있어요.`)) return;
        try {
            await deleteSavedAnalysesApi([a.inputId]);
        } catch {
            window.alert("저장한 분석을 빼지 못했어요. 잠시 후 다시 시도해 주세요.");
            return;
        }
        const rest = analyses.filter((x) => x.id !== a.id);
        setAnalyses(rest);
        if (linkedId === a.id) setLinkedId(rest[0]?.id ?? null); // 연결 중이던 것을 뺐으면 다음 것으로
        if (rest.length === 0) setLinkEnabled(false);
    };

    // 검토가 끝나 다른 화면으로 넘어갈 때 이 페이지 상태를 처음으로 되돌림
    // (next.config의 cacheComponents 때문에 다시 들어오면 이전 상태가 그대로 살아나서
    //  "AI 검토 중" 모달이 다시 뜨는 것을 막기 위함)
    const resetPage = () => {
        setModal(null);
        setPolling(false);
        setJob(null);
        setPendingFile(null);
        setUploadError(false);
        setUploadMessage(null);
        setPollNotice(null);
        setStatus("PENDING");
        clearActiveJob();
    };

    // 결과 화면 안내 모달의 "분석 취소": ?reset=1 로 들어오면 파일·상권 연결 선택을 처음 상태로 돌리고 주소에서 지운다
    const resetParam = useSearchParams().get("reset");
    useEffect(() => {
        if (resetParam !== "1") return;
        /* eslint-disable react-hooks/set-state-in-effect -- 주소(외부 입력)에 맞춰 화면을 처음 상태로 되돌린다 */
        resetPage();
        setLinkEnabled(analyses.length > 0);
        setLinkedId(analyses[0]?.id ?? null);
        setRequestedMissing(false);
        /* eslint-enable react-hooks/set-state-in-effect */
        router.replace("/report-job");
        // eslint-disable-next-line react-hooks/exhaustive-deps -- resetParam 이 바뀔 때만 한 번 처리한다
    }, [resetParam]);

    // 로그인이 풀린 경우(401)는 로그인 모달로
    const isAuthError = (e: unknown) => {
        if (e instanceof ApiError && e.status === 401) {
            setModal("login");
            return true;
        }
        return false;
    };

    // 진행 모달부터 이어서 보여줌: 다시 검토하기(?resume=) 또는 분석 중 새로고침한 경우
    useEffect(() => {
        const fromStore = resumeJobId === null;
        const targetId = resumeJobId ?? loadActiveJob();
        if (targetId === null) return;
        getReportJob(targetId)
            .then((resumed) => {
                // 이미 끝난 요청이면 진행 모달을 띄우지 않고 결과 화면으로
                if (resumed.status === "COMPLETED") {
                    clearActiveJob();
                    router.replace(`/report-job/result?job=${resumed.id}`);
                    return;
                }
                if (resumed.status === "FAILED") {
                    clearActiveJob();
                    router.replace(`/report-job/result?job=${resumed.id}&status=failed`);
                    return;
                }
                // 새로고침으로 이어 보는 경우, 아직 시작하지 않은 요청이면 진행 모달을 띄우지 않는다
                if (fromStore && resumed.status === "PENDING") {
                    clearActiveJob();
                    return;
                }
                saveActiveJob(resumed.id);
                setJob(resumed);
                setStatus(resumed.status);
                setModal("progress");
                setPolling(true);
            })
            .catch((e) => {
                if (fromStore) {
                    if (e instanceof ApiError && e.status === 404) clearActiveJob(); // 지워진 요청
                    return; // 새로고침 이어 보기는 조용히 넘어간다
                }
                if (!isAuthError(e)) alert(errorText(e, "검토 정보를 불러오지 못했어요."));
            });
    }, [resumeJobId, router]);

    // 파일 선택 / 드롭 → 바로 업로드
    const handleFile = async (next: File) => {
        if (uploading) return; // 업로드 중에 또 올리면 요청이 겹쳐 파일이 꼬인다
        if (!isLoggedIn) {
            setModal("login");
            return;
        }
        const message = validateFile(next);
        if (message) {
            alert(message);
            return;
        }

        // 이미 올린 파일이 있으면 서버에서도 지우고 교체
        if (job) deleteReportJob(job.id).catch(() => {});

        setJob(null);
        setUploadError(false);
        setUploadMessage(null);
        setPendingFile({ name: next.name, size: next.size });
        setUploading(true);

        try {
            setJob(await uploadReportFile(next));
        } catch (e) {
            if (isAuthError(e)) {
                setPendingFile(null);
            } else if (e instanceof ApiError && e.status === 400) {
                alert(e.message); // 형식 · 용량 · 빈 파일 안내
                setPendingFile(null);
            } else {
                setUploadMessage(uploadErrorMessage(e));
                setUploadError(true); // 전송 실패 → 빨간 오류 화면
            }
        } finally {
            setUploading(false);
        }
    };

    // 삭제
    const handleRemove = async () => {
        if (job) {
            try {
                await deleteReportJob(job.id);
            } catch (e) {
                if (!isAuthError(e)) alert(errorText(e, "삭제하지 못했어요."));
                return;
            }
        }
        setJob(null);
        setPendingFile(null);
        setUploadError(false);
        setUploadMessage(null);
    };

    const [sent, setSent] = useState(false); // 버튼에 "분석 요청 완료"를 잠깐 보여준다

    // 화면 닫기 → 업로드 화면 처음 상태로. 서버의 분석은 계속되고, 끝나면 마이페이지에서 볼 수 있다
    const handleCancel = () => {
        if (!confirm("화면을 닫을까요?\n분석은 서버에서 계속되고, 끝나면 마이페이지에서 결과를 볼 수 있어요.")) return;

        resetPage(); // 상태 확인 멈춤 · 진행 모달 닫기 · 올린 파일 비우기

        // 다시 검토하기로 들어온 경우 주소의 ?resume=번호 지우기
        if (resumeJobId !== null) router.replace("/report-job");
    };

    // 분석 시작하기 (withoutLink: 상권 분석 연결 없이 기획서만 검토)
    const handleStart = async (withoutLink = false) => {
        if (!job || uploading || uploadError || starting || sent) return;
        if (job.status !== "PENDING") return;
        if (!isLoggedIn) return setModal("login");

        const ok = await refreshPremium();
        if (ok === null) {
            alert("구독 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
            return;
        }
        if (!ok) return setModal("premium");

        await runStart(false, withoutLink);
    };

    // 매출 데이터가 없는 상권 안내 → "기획서만 검토하기": 연결을 끄고 바로 검토를 시작한다
    // (파일을 아직 올리지 않았으면 연결만 끄고, 시작은 파일을 올린 뒤 시작 버튼으로)
    const handleReviewWithoutLink = () => {
        setLinkEnabled(false);
        if (job) handleStart(true);
    };

    // 매출 데이터가 없는 상권 안내 → "다른 상권 분석 연결하기": 선택을 풀고 목록에서 다시 고르게 한다
    const handlePickAnother = () => {
        setRequestedMissing(false);
        setLinkedId(null);
    };

    // 실제 시작 요청. 상권을 연결했으면 analysisId를 함께 보내 서버가 불일치를 확인한다
    // (withoutLink: 방금 연결을 껐어도 state 반영 전이라 직접 받아서 연결 없이 보낸다)
    const runStart = async (force: boolean, withoutLink = false) => {
        if (!job) return;
        setStarting(true);
        try {
            const started = await startReportJob(job.id, linkEnabled && !withoutLink ? linkedId : null, force);
            // 이미 검토한 파일(같은 상권 연결)이면 분석 팝업 없이 저장된 결과로 바로 이동 (방금 올린 요청은 서버가 지움)
            if (started.reused) {
                resetPage();
                router.push(`/report-job/result?job=${started.id}`);
                return;
            }
            saveAreaNotices(job.id, started.areaNotices);
            saveActiveJob(job.id);
            setStarting(false);
            setSent(true);
            await new Promise((resolve) => setTimeout(resolve, 400));
            setSent(false);
            setStatus(started.status);
            setPollNotice(null);
            setModal("progress");
            setPolling(true);
        } catch (e) {
            if (e instanceof MismatchError) {
                if (process.env.NODE_ENV === "development") console.log("[report-job] 불일치 팝업 표시: true", e.data);
                setMismatch(e.data);
            } else if (e instanceof InsufficientError) {
                if (process.env.NODE_ENV === "development") console.log("[report-job] 내용 부족 팝업 표시: true", e.data);
                setInsufficient(e.data);
            } else if (isAuthError(e)) {
                // 로그인 모달은 isAuthError에서 열었다
            } else if (e instanceof ApiError && e.status === 403) {
                setModal("premium"); // 구독이 필요한 경우
            } else if (e instanceof ApiError && e.status === 404) {
                alert("검토 요청을 찾을 수 없어요. 파일을 다시 올려 주세요.");
                setJob(null);
                setPendingFile(null);
            } else {
                alert(errorText(e, "검토를 시작하지 못했어요."));
            }
        } finally {
            setStarting(false);
        }
    };

    // 검토 진행 상태 확인 (2초 간격, 앞 요청이 끝난 뒤에 다음 요청)
    // 멈추는 경우: 완료/실패, 로그인 만료(401), 지워진 요청(404), 연속 실패, 10분 초과
    useEffect(() => {
        if (!polling || !job) return;
        const id = job.id;
        const startedAt = Date.now();
        const controller = new AbortController();
        let stopped = false;
        let fails = 0;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const stopWithNotice = (notice: string) => {
            setPolling(false);
            setPollNotice(notice);
        };

        const tick = async () => {
            if (stopped) return;
            try {
                const latest = await getReportJob(id, controller.signal);
                if (stopped) return;
                fails = 0;
                setStatus(latest.status);

                if (latest.status === "COMPLETED") {
                    resetPage();
                    markNoticePending(id); // 방금 끝났을 때만 결과 화면에서 안내 모달을 띄운다
                    router.push(`/report-job/result?job=${id}`);
                    return;
                }
                if (latest.status === "FAILED") {
                    resetPage();
                    router.push(`/report-job/result?job=${id}&status=failed`);
                    return;
                }
            } catch (e) {
                if (stopped) return;
                if (e instanceof ApiError && e.status === 401) {
                    setPolling(false);
                    setModal("login");
                    return;
                }
                if (e instanceof ApiError && e.status === 404) {
                    resetPage();
                    alert("검토 요청을 찾을 수 없어요. 이미 삭제되었을 수 있어요.");
                    return;
                }
                fails += 1;
                if (fails >= POLL_MAX_FAILS) {
                    stopWithNotice("서버와 연결이 불안정해서 진행 상태를 확인하지 못했어요. 분석은 계속되고 있을 수 있어요. 잠시 후 다시 확인해 주세요.");
                    return;
                }
            }
            if (Date.now() - startedAt > POLL_MAX_MS) {
                stopWithNotice("10분이 넘게 걸리고 있어요. 분석은 계속되고 있을 수 있어요. 마이페이지에서 결과를 확인하거나, 다시 확인해 주세요.");
                return;
            }
            timer = setTimeout(tick, POLL_INTERVAL_MS);
        };
        timer = setTimeout(tick, POLL_INTERVAL_MS);

        return () => {
            stopped = true;
            if (timer) clearTimeout(timer);
            controller.abort();
        };
    }, [polling, job, router]);

    const shownFile = job
        ? { name: job.fileName, size: job.fileSize, pageCount: job.pageCount }
        : pendingFile
            ? { name: pendingFile.name, size: pendingFile.size, pageCount: null }
            : null;
    const fileState = uploadError ? "error" : uploading ? "uploading" : "done";
    const noFile = !job || uploadError; // 파일을 올리기 전에는 시작 버튼을 회색으로 막는다

    return (
        // pt: 헤더 높이 (소개 페이지에서 맞춘 숫자와 동일하게)
        <div className="pt-[96px] overflow-x-hidden">
            <section>
                <div className="w-[1358px] mx-auto pt-[120px] pb-[175px]">
                    {/* 제목 뒤 격자 배경. 배경은 위아래로 넓게 퍼지고 아래 칸의 클릭은 막지 않는다 */}
                    <div className="relative isolate">
                        <GridBeams className="absolute -top-[150px] -bottom-[110px] left-0 -z-10 h-[calc(100%+260px)] w-full" />
                        <h1 className="text-center text-[48px] font-bold leading-[1.3] text-[#111]">
                            기획서 AI 분석
                        </h1>
                        <p className="mt-[19px] text-center text-[24px] leading-[1.3] text-[#666]">
                            사업계획서를 올리면 AI가 검토해 드려요
                        </p>
                    </div>

                    <div className="mt-[129px]">
                        <FileDropBox
                            error={uploadError}
                            errorMessage={uploadMessage}
                            busy={uploading}
                            canUpload={isLoggedIn && premium === true}
                            onBlocked={async () => {
                                if (!isLoggedIn) return setModal("login");
                                // 결제 직후라면 최신 상태를 확인해 막혀 있던 업로드를 풀어 준다
                                const ok = await refreshPremium();
                                if (ok === null) alert("구독 상태를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
                                else if (!ok) setModal("premium");
                            }}
                            onFile={handleFile}
                        />
                    </div>

                    {/* 기획서 작성 가이드 (양식 · 예시 내려받기) */}
                    <div className="mt-[16px] flex flex-col items-end">
                        <p className="text-[16px] text-[#6b6b6b]">이렇게 쓰면 좋아요!</p>
                        <button
                            type="button"
                            onClick={() => setModal("guide")}
                            className="group mt-[8px] inline-flex items-center gap-[6px] pb-[4px] text-[16px] font-semibold text-[#0b7468] cursor-pointer transition-colors hover:text-[#075a51] hover:border-[#075a51]"
                        >
                            기획서 양식 · 작성 예시 보기
                            <span className="inline-block transition-transform duration-300 group-hover:translate-x-[4px] motion-reduce:transition-none">
                                →
                            </span>
                        </button>
                    </div>

                    {shownFile && (
                        <div className="mt-[25px]">
                            <FileItem
                                fileName={shownFile.name}
                                fileSize={shownFile.size}
                                pageCount={shownFile.pageCount}
                                state={fileState}
                                onRemove={handleRemove}
                            />
                        </div>
                    )}

                    {/* 상권 분석 결과 연결 (선택) */}
                    <div className="mt-[40px]">
                        <AnalysisLinkWidget
                            enabled={linkEnabled}
                            onToggle={setLinkEnabled}
                            analyses={analyses}
                            loading={analysesLoading}
                            selectedId={linkedId}
                            onSelect={(id) => {
                                setRequestedMissing(false);
                                setLinkedId(id);
                            }}
                            notSaved={requestedMissing}
                            onDelete={handleDeleteAnalysis}
                            busy={uploading || starting || sent}
                            onReviewWithoutLink={handleReviewWithoutLink}
                            onPickAnother={handlePickAnother}
                        />
                    </div>

                    {/* 상권분석 입력 화면의 유리 버튼과 같은 디자인·모션. 화면에 붙어 따라오지 않고 제자리에 둔다 */}
                    <form
                        className={`mt-[30px] transition-[filter,opacity] duration-300 ${noFile ? "opacity-60 grayscale" : ""}`}
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleStart();
                        }}
                    >
                        <LiquidSubmitButton
                            state={sent ? "ok" : starting ? "load" : "idle"}
                            disabled={noFile || uploading || starting || sent}
                            label="분석 시작하기 →"
                            doneLabel="분석 요청 완료"
                            expanded
                        />
                    </form>
                </div>
            </section>

            {modal === "progress" && job && (
                <ReviewProgressModal
                    fileName={job.fileName}
                    status={status}
                    isImage={["png", "jpg", "jpeg"].includes(getExt(job.fileName))}
                    notice={pollNotice}
                    onRetryPoll={() => {
                        setPollNotice(null);
                        setPolling(true);
                    }}
                    onCancel={handleCancel}
                />
            )}
            {modal === "login" && <LoginRequiredModal onClose={() => setModal(null)} />}
            {modal === "premium" && <PremiumModal onClose={() => setModal(null)} />}
            {mismatch && (
                <AreaMismatchModal
                    data={mismatch}
                    onClose={() => setMismatch(null)}
                    onForce={() => {
                        setMismatch(null);
                        runStart(true);
                    }}
                />
            )}
            {insufficient && (
                <PlanInsufficientModal
                    data={insufficient}
                    onClose={() => setInsufficient(null)}
                    onForce={() => {
                        setInsufficient(null);
                        runStart(true, true); // 상권 연결 없이 보낸 경우에만 뜨는 모달이라 연결 없이 다시 보낸다
                    }}
                />
            )}
            {modal === "guide" && <PlanGuideModal onClose={() => setModal(null)} />}
        </div>
    );
}