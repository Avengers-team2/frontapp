"use client"

import { deleteReportJobApi, getMyReportJobsApi, getReportExportUrlApi } from "@/api/report/report.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { ReportJobStatus } from "@/types/report";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import Pagination from "../../posts/_component/Pagination";
import DeleteConfirmModal from "./DeleteConfirmModal";
import MyPageListHeader from "./MyPageListHeader";
import MyPageToast from "./MyPageToast";
import SelectAllBar from "./SelectAllBar";
import useToast from "./useToast";

const PAGE_SIZE = 10;

// 처리 상태 배지 (완료·실패 외 진행 단계는 모두 "처리 중")
const STATUS_DONE = { label: "완료", className: "bg-sub-50 text-sub-700" };
const STATUS_PROCESSING = { label: "처리 중", className: "bg-surface text-ink-500" };
const STATUS_FAILED = { label: "실패", className: "bg-[#FEEDED] text-[#C02D2D]" };

// 삭제 가능한지 (진행 중인 검토는 백엔드에서 막음)
// 단, 시작 후 10분이 지나도 처리 중이면 멈춘 것으로 보고 삭제 허용 (백엔드 STUCK_AFTER와 같은 기준)
const STUCK_AFTER_MS = 10 * 60 * 1000;
const isDeletable = (status: ReportJobStatus, createdAt: string | null) =>
    status === "COMPLETED" || status === "FAILED" || status === "PENDING" ||
    (createdAt !== null && Date.now() - new Date(createdAt).getTime() > STUCK_AFTER_MS);

const getStatusStyle = (status: ReportJobStatus) => {
    if (status === "COMPLETED") return STATUS_DONE;
    if (status === "FAILED") return STATUS_FAILED;
    return STATUS_PROCESSING;
}

// 날짜 → "2026-11-04" 형식
const formatDate = (value: string | null) => {
    if (!value) return "";
    const d = new Date(value);
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${month}-${day}`;
}

// 기획서 검토 목록 (GET /reports/jobs) — 완료된 것만 PDF 다운로드, 체크해서 여러 건 삭제
export default function MyReportList() {
    const [page, setPage] = useState(1);
    const [checkedIds, setCheckedIds] = useState<number[]>([]);
    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const [isDeleteAll, setIsDeleteAll] = useState(false); // 전체 삭제로 연 팝업인지 (팝업 문구용)
    const { message, showToast } = useToast();
    const queryClient = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ["myReportJobs", page],
        queryFn: () => getMyReportJobsApi(page, PAGE_SIZE),
        placeholderData: keepPreviousData,
        staleTime: 0, // 기획서 검토는 검토 화면에서 하므로 들어올 때마다 새로 불러오기
    });

    const pageData = data?.data;
    const reports = pageData?.items ?? [];

    // 이 페이지에서 선택할 수 있는 것 (진행 중인 검토는 삭제 불가라 선택도 안 됨)
    const selectableIds = reports.filter((r) => isDeletable(r.reportJobStatus, r.reportJobCreatedAt)).map((r) => r.reportJobId);
    const allChecked = selectableIds.length > 0 && selectableIds.every((id) => checkedIds.includes(id));

    const toggleCheck = (id: number) => {
        setCheckedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
    }
    const toggleAll = () => setCheckedIds(allChecked ? [] : selectableIds);

    // 페이지를 넘기면 선택 초기화 (전체 선택은 지금 페이지 기준)
    const handlePageChange = (next: number) => {
        setPage(next);
        setCheckedIds([]);
    }

    // TODO: /reports/jobs에 keyword가 생기면 검색 연결 (희수에게 요청 예정)
    const handleSearch = () => {}

    // PDF 다운로드: 링크 발급(GET /reports/jobs/{id}/export) → 그 주소로 이동하면 바로 내려받기
    const [downloadingId, setDownloadingId] = useState<number | null>(null);
    const handleDownloadClick = async (reportJobId: number) => {
        setDownloadingId(reportJobId);
        try {
            const res = await getReportExportUrlApi(reportJobId);
            const url = res.data?.downloadUrl;
            if (!url) throw new Error("다운로드 주소를 받지 못했어요.");
            window.location.href = url; // S3가 attachment로 내려줘서 페이지 이동 없이 파일만 받아짐
            showToast("검토 보고서를 내려받았어요");
        } catch (err) {
            window.alert(err instanceof Error ? err.message : "검토 보고서를 내려받지 못했어요.");
        } finally {
            setDownloadingId(null);
        }
    }

    // 삭제 (휴지통 1건 / 선택 삭제 여러 건) — 삭제 API가 1건씩이라 차례로 호출, 실패한 건 따로 알림
    const deleteMutation = useMutation({
        mutationFn: async (ids: number[]) => {
            const failed: string[] = [];
            for (const id of ids) {
                try {
                    await deleteReportJobApi(id);
                } catch (err) {
                    failed.push(err instanceof Error ? err.message : String(id));
                }
            }
            return { deletedCount: ids.length - failed.length, failed };
        },
        onSuccess: ({ deletedCount, failed }, ids) => {
            setDeleteTargetIds(null);
            setCheckedIds((prev) => prev.filter((v) => !ids.includes(v)));
            // 지금 페이지를 전부 지웠으면 앞 페이지로
            if (deletedCount >= reports.length && page > 1) setPage(page - 1);
            queryClient.invalidateQueries({ queryKey: ["myReportJobs"] });
            queryClient.invalidateQueries({ queryKey: ["myReportJobsPreview"] });
            if (deletedCount > 0) showToast(deletedCount === 1 ? "검토 기록을 삭제했어요" : `검토 기록 ${deletedCount}건을 삭제했어요`);
            if (failed.length > 0) window.alert(`${failed.length}건은 삭제하지 못했어요.\n${failed[0]}`);
        },
    });

    return (
        <section>
            <MyPageToast message={message} compact />
            <MyPageListHeader total={pageData?.total_count ?? 0} placeholder="검토한 기획서를 검색해 주세요" onSearch={handleSearch} />

            <div className="mt-6 h-0.5 bg-sub" />

            {isLoading ? (
                <Loading />
            ) : error ? (
                <ErrorComponent />
            ) : reports.length === 0 ? (
                <p className="py-20 text-center text-lg text-ink-300">검토한 기획서가 없어요.</p>
            ) : (
                <>
                    <SelectAllBar
                        checked={allChecked}
                        selectedCount={checkedIds.length}
                        disabled={selectableIds.length === 0}
                        onToggleAll={toggleAll}
                        onDeleteSelected={() => {
                            setIsDeleteAll(false);
                            setDeleteTargetIds(checkedIds);
                        }}
                        onDeleteAll={() => {
                            setIsDeleteAll(true);
                            setDeleteTargetIds(selectableIds);
                        }}
                    />
                    <ul>
                        {reports.map((report) => {
                            const status = getStatusStyle(report.reportJobStatus);
                            const deletable = isDeletable(report.reportJobStatus, report.reportJobCreatedAt);
                            const isChecked = checkedIds.includes(report.reportJobId);
                            return (
                                <li key={report.reportJobId} className="flex items-center justify-between border-b border-line-light py-6 pl-4.5 pr-7.5">
                                    <label className={`flex items-center gap-5 ${deletable ? "cursor-pointer" : "cursor-default"}`}>
                                        <input
                                            type="checkbox"
                                            checked={isChecked}
                                            onChange={() => toggleCheck(report.reportJobId)}
                                            disabled={!deletable}
                                            className="sr-only"
                                        />
                                        {isChecked ? (
                                            <span className="flex size-5.5 items-center justify-center rounded-md bg-main-dark text-sm font-bold text-white">✓</span>
                                        ) : (
                                            <span className={`size-5.5 rounded-md border-[1.5px] border-[#C9D2DC] bg-white ${deletable ? "" : "opacity-40"}`} />
                                        )}
                                        <span className="flex items-center gap-4">
                                            <span className="flex h-9 items-center rounded-full bg-surface px-4 text-base font-medium text-ink-500">{report.reportJobFileType.toUpperCase()}</span>
                                            <span className="text-xl font-medium text-ink-900">{report.reportJobFileName}</span>
                                            <span className={`flex h-7.5 items-center rounded-full px-2.5 text-[15px] font-bold ${status.className}`}>{status.label}</span>
                                        </span>
                                    </label>
                                    <div className="flex items-center gap-8">
                                        {report.reportJobStatus === "COMPLETED" && (
                                            <div className="flex items-center gap-2">
                                            <Link
                                                href={`/report-job/result?job=${report.reportJobId}`}
                                                className="flex h-10 items-center rounded-full border border-line bg-white px-4 text-base font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                                            >
                                                결과 보기
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => handleDownloadClick(report.reportJobId)}
                                                disabled={downloadingId === report.reportJobId}
                                                className="flex h-10 items-center rounded-full border border-line bg-white px-4 text-base font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)] disabled:opacity-40"
                                            >
                                                {downloadingId === report.reportJobId ? "준비 중..." : "PDF 다운로드"}
                                            </button>
                                            </div>
                                        )}
                                        {/* 날짜 ↔ 휴지통 간격은 내 분석 목록과 같게 (gap-4) */}
                                        <div className="flex items-center gap-4">
                                            <span className="text-base text-ink-300">{formatDate(report.reportJobCreatedAt)}</span>
                                            {deletable && (
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTargetIds([report.reportJobId])}
                                                    aria-label="삭제"
                                                    className="text-danger"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}

            <Pagination page={page} totalPages={pageData?.total_pages} onPageChange={handlePageChange} />

            {deleteTargetIds !== null && (
                <DeleteConfirmModal
                    isPending={deleteMutation.isPending}
                    title={isDeleteAll ? `이 페이지의 검토 기록 ${deleteTargetIds.length}건을 모두 삭제할까요?` : undefined}
                    onCancel={() => setDeleteTargetIds(null)}
                    onConfirm={() => deleteMutation.mutate(deleteTargetIds)}
                />
            )}
        </section>
    );
}
