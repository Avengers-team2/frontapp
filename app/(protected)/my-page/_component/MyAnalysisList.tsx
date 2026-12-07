"use client"

import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deleteSavedAnalysesApi, getMySavedAnalysesApi, MY_SAVED_ANALYSES_QUERY_KEY } from "../_lib/myAnalysis.api";
import DeleteConfirmModal from "./DeleteConfirmModal";
import MyPageListHeader from "./MyPageListHeader";
import MyPageToast from "./MyPageToast";
import SelectAllBar from "./SelectAllBar";
import useToast from "./useToast";

// 내 분석 (저장한 분석 목록) — 체크한 2곳 비교하기, 체크해서 여러 건 삭제
export default function MyAnalysisList() {
    const [keyword, setKeyword] = useState("");
    const [checkedIds, setCheckedIds] = useState<number[]>([]);

    const [deleteTargetIds, setDeleteTargetIds] = useState<number[] | null>(null);
    const { message, showToast } = useToast();
    const queryClient = useQueryClient();

    // 저장한 분석 목록 (GET /analyses/saved)
    const { data, isLoading, error } = useQuery({
        queryKey: [MY_SAVED_ANALYSES_QUERY_KEY],
        queryFn: getMySavedAnalysesApi,
    });
    const analyses = (data?.data ?? []).filter((a) => a.label.includes(keyword) || a.summary.includes(keyword));

    // 체크 / 체크 해제 (삭제는 여러 곳, 비교는 정확히 2곳일 때만 버튼이 켜짐)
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

    // TODO: 비교 페이지가 생기면 이동 (분석 결과 쪽 담당)
    const handleCompareClick = () => {
        window.alert("비교 페이지는 준비 중이에요.");
    }

    return (
        <section>
            <MyPageToast message={message} />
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
                onDeleteSelected={() => setDeleteTargetIds(checkedIds)}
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
                                {/* TODO: /analyses/saved 응답에 상권 코드·업종 코드가 생기면 쿼리(area·areaName·industry·industryCode)도 붙이기 → 지금은 지도 점포 마커·경쟁 현황이 비어 보일 수 있음 */}
                                <Link
                                    href={`/analysis/result/${analysis.input_id}`}
                                    className="flex h-10 items-center rounded-full border border-line bg-white px-4 text-base font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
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

            <div className="mt-7 flex items-center justify-between">
                <p className="text-lg leading-[1.6] text-ink-200">삭제하면 저장한 분석이 사라져요. 삭제 전에 대상을 다시 확인해 주세요.</p>
                <button
                    type="button"
                    onClick={handleCompareClick}
                    disabled={checkedIds.length !== 2}
                    className="flex h-14 items-center whitespace-pre rounded-full bg-linear-to-r from-main-dark via-[#1D5466] via-55% to-sub px-7.5 text-[19px] font-bold text-white disabled:opacity-40"
                >
                    {`선택한 ${checkedIds.length}곳 비교하기  →`}
                </button>
            </div>

            {deleteTargetIds !== null && (
                <DeleteConfirmModal
                    isPending={deleteMutation.isPending}
                    onCancel={() => setDeleteTargetIds(null)}
                    onConfirm={() => deleteMutation.mutate(deleteTargetIds)}
                />
            )}
        </section>
    );
}
