"use client"

import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deleteSavedAnalysesApi, getMySavedAnalysesApi, MY_SAVED_ANALYSES_QUERY_KEY, type MySavedAnalysisItem } from "../_lib/myAnalysis.api";
import DeleteConfirmModal from "./DeleteConfirmModal";
import MyPageListHeader from "./MyPageListHeader";
import MyPageToast from "./MyPageToast";
import SelectAllBar from "./SelectAllBar";
import useToast from "./useToast";

// 결과 화면 주소. 결과 화면은 상권·업종을 쿼리로 받아 지도 점포 마커·검색창 문구를 그린다 (상권 분석 입력 화면과 같은 쿼리)
function toResultHref(a: MySavedAnalysisItem): string {
    const query = new URLSearchParams();
    if (a.trdar_cd) query.set("area", a.trdar_cd);
    if (a.area_name) query.set("areaName", a.area_name);
    if (a.industry_name) query.set("industry", a.industry_name);
    if (a.industry_code) query.set("industryCode", a.industry_code);
    const qs = query.toString();
    return `/analysis/result/${a.input_id}${qs ? `?${qs}` : ""}`;
}

// 내 분석 (저장한 분석 목록) — 결과 보기, 체크해서 여러 건 삭제
export default function MyAnalysisList() {
    const [keyword, setKeyword] = useState("");
    const [checkedIds, setCheckedIds] = useState<number[]>([]);

    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const [isDeleteAll, setIsDeleteAll] = useState(false); // 전체 삭제로 연 팝업인지 (팝업 문구용)
    const { message, showToast } = useToast();
    const queryClient = useQueryClient();

    // 저장한 분석 목록 (GET /analyses/saved)
    const { data, isLoading, error } = useQuery({
        queryKey: [MY_SAVED_ANALYSES_QUERY_KEY],
        queryFn: getMySavedAnalysesApi,
        staleTime: 0, // 분석 저장은 결과 화면에서 하므로 들어올 때마다 새로 불러오기
    });
    const analyses = (data?.data ?? []).filter((a) => a.label.includes(keyword) || a.summary.includes(keyword));

    // 체크 / 체크 해제 (선택 삭제용)
    const toggleCheck = (id: number) => {
        setCheckedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
    }

    // 전체 선택 (지금 검색으로 보이는 목록 기준)
    const visibleIds = analyses.map((a) => a.input_id);
    const allChecked = visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    const toggleAll = () => setCheckedIds(allChecked ? [] : visibleIds);

    // 휴지통 1건 / 선택 삭제 여러 건 → 팝업에서 삭제 (DELETE /analyses/saved, 여러 건 한 번에)
    const deleteMutation = useMutation({
        mutationFn: (inputIds: number[]) => deleteSavedAnalysesApi(inputIds),
        onSuccess: (_, inputIds) => {
            setCheckedIds((prev) => prev.filter((v) => !inputIds.includes(v)));
            setDeleteTargetIds(null);
            queryClient.invalidateQueries({ queryKey: [MY_SAVED_ANALYSES_QUERY_KEY] });
            showToast(inputIds.length === 1 ? "저장한 분석을 삭제했어요" : `저장한 분석 ${inputIds.length}곳을 삭제했어요`);
        },
        onError: (err) => window.alert(err.message),
    });

    return (
        <section>
            <MyPageToast message={message} compact />
            <MyPageListHeader total={analyses.length} placeholder="저장한 분석을 검색해 주세요" onSearch={setKeyword} />

            <div className="mt-6 h-0.5 bg-sub" />

            {isLoading ? (
                <Loading />
            ) : error ? (
                <ErrorComponent />
            ) : analyses.length === 0 ? (
                <p className="py-20 text-center text-lg text-ink-300">저장한 분석이 없어요.</p>
            ) : (
            <>
            <SelectAllBar
                checked={allChecked}
                selectedCount={checkedIds.length}
                onToggleAll={toggleAll}
                onDeleteSelected={() => {
                    setIsDeleteAll(false);
                    setDeleteTargetIds(checkedIds);
                }}
                onDeleteAll={() => {
                    setIsDeleteAll(true);
                    setDeleteTargetIds(visibleIds);
                }}
            />
            <ul>
                {analyses.map((analysis) => {
                    const isChecked = checkedIds.includes(analysis.input_id);
                    return (
                        <li key={analysis.input_id} className="flex items-center justify-between border-b border-line-light py-6 pl-4.5 pr-7.5">
                            <label className="flex cursor-pointer items-center gap-5">
                                <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleCheck(analysis.input_id)}
                                    className="sr-only"
                                />
                                {isChecked ? (
                                    <span className="flex size-5.5 items-center justify-center rounded-md bg-main-dark text-sm font-bold text-white">✓</span>
                                ) : (
                                    <span className="size-5.5 rounded-md border-[1.5px] border-[#C9D2DC] bg-white" />
                                )}
                                <span className="text-xl font-medium text-ink-900">{analysis.label}</span>
                            </label>
                            <div className="flex items-center gap-8">
                                {/* 결과 화면으로 이동 (기획서 검토의 PDF 다운로드 버튼과 같은 모양) */}
                                <Link
                                    href={toResultHref(analysis)}
                                    className="flex h-10 items-center rounded-full border border-line bg-white px-4 text-base font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)] transition-colors hover:bg-surface"
                                >
                                    결과 보기
                                </Link>
                                <div className="flex items-center gap-4">
                                    <span className="text-base text-ink-300">{analysis.summary}</span>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTargetIds([analysis.input_id])}
                                        aria-label="삭제"
                                        className="text-danger"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
            </>
            )}

            {deleteTargetIds !== null && (
                <DeleteConfirmModal
                    isPending={deleteMutation.isPending}
                    title={isDeleteAll ? `저장한 분석 ${deleteTargetIds.length}건을 모두 삭제할까요?` : undefined}
                    onCancel={() => setDeleteTargetIds(null)}
                    onConfirm={() => deleteMutation.mutate(deleteTargetIds)}
                />
            )}
        </section>
    );
}
