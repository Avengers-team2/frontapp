"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError, getAnalysisResultDetail, runAnalysis } from "@/api/analysis/analysis.api";
import { toLoginHref } from "@/lib/loginRedirect";
import type { AnalysisRunResult } from "@/types/analysis";
import type { AnalysisStep } from "@/types/analysis-result";
import { toForecastView } from "./analysisResult.mapper";

// 개발 모드(strict mode)에서 같은 id 로 두 번 실행되지 않게 진행 중인 요청을 공유한다
const inflight = new Map<string, Promise<AnalysisRunResult>>();
// 이미 받은 결과 (지도·탭·결과 화면이 같은 값을 다시 요청하지 않게 한다)
const finished = new Map<string, AnalysisRunResult>();

// 이미 받아 둔 결과가 있으면 바로 돌려준다 (화면을 그리기 전에 동기로 꺼낼 수 있다)
export function peekRun(id: string): AnalysisRunResult | null {
  return finished.get(id) ?? null;
}

// 실행 결과 + 그래프용 상세 값까지 한 번에 받아 둔다. 탭을 옮겨도 로딩 없이 바로 보이도록 여기서 미리 채운다.
export function runOnce(id: string) {
  const done = finished.get(id);
  if (done) return Promise.resolve(done);
  let p = inflight.get(id);
  if (!p) {
    p = runAnalysis(id)
      .then(async (r) => {
        const full: AnalysisRunResult = r.analysis_result_detail
          ? r
          : { ...r, analysis_result_detail: (await getAnalysisResultDetail(id).catch(() => null))?.analysis_result_detail };
        finished.set(id, full);
        return full;
      })
      .finally(() => inflight.delete(id));
    inflight.set(id, p);
  }
  return p;
}

// 이 시간 안에 결과가 오면(이미 분석한 조건이라 서버가 저장된 결과를 바로 돌려준 경우) 분석 중 팝업을 띄우지 않는다
const POPUP_DELAY_MS = 500;

// 상태코드별 안내 문구 (401 은 호출하는 쪽에서 로그인 화면으로 보낸다)
function toMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 404) return "분석 조건을 찾을 수 없습니다. 다시 입력해 주세요.";
    if (err.status === 422) return err.message || "지원하지 않는 업종 코드입니다.";
    if (err.status === 503) return "잠시 후 다시 시도해 주세요.";
    return err.message || "분석 결과를 불러오지 못했습니다.";
  }
  return err instanceof Error ? err.message : "분석 결과를 불러오지 못했습니다.";
}

// 열릴 때 분석을 실행하고(저장된 결과가 있으면 서버가 같은 값을 돌려준다), 응답을 화면용으로 바꿔 돌려준다.
export function useAnalysisResult(id: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const areaName = searchParams.get("areaName");
  const industry = searchParams.get("industry");
  const industryCode = searchParams.get("industryCode");

  // 이미 받아 둔 결과(다른 탭에서 미리 돌린 것 포함)는 로딩 없이 바로 보여 준다
  const cached = peekRun(id);
  const [raw, setRaw] = useState<AnalysisRunResult | null>(cached);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(!cached);
  // 단계 표시: 0 = 1단계 진행 중, 1 = 1단계 완료(2단계 진행), 2 = 2단계 완료(3단계 진행), 3 = 전부 완료
  // 결과가 먼저 와도 단계가 순서대로 체크되도록 시간을 두고, 이미 받아 둔 결과면 바로 3단계로 간다
  const [stage, setStage] = useState(cached ? 3 : 0);
  // 분석 중 팝업은 바로 띄우지 않고 POPUP_DELAY_MS 동안 결과를 기다려 본 뒤에 띄운다
  const [showPopup, setShowPopup] = useState(false);
  const showPopupRef = useRef(false);
  useEffect(() => {
    if (peekRun(id)) return;
    const t = window.setTimeout(() => {
      showPopupRef.current = true;
      setShowPopup(true);
    }, POPUP_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [id]);
  useEffect(() => {
    // 팝업이 뜨기 전에는 단계 애니메이션을 돌리지 않는다
    if (!showPopup) return;
    if (stage === 0) {
      const t = window.setTimeout(() => setStage(1), 900);
      return () => window.clearTimeout(t);
    }
    if (stage === 1 && !isPending) {
      const t = window.setTimeout(() => setStage(2), 500);
      return () => window.clearTimeout(t);
    }
    if (stage === 2) {
      const t = window.setTimeout(() => setStage(3), 800);
      return () => window.clearTimeout(t);
    }
  }, [stage, isPending, showPopup]);

  useEffect(() => {
    let alive = true;
    runOnce(id)
      .then((data) => {
        if (!alive) return;
        setRaw(data);
        setIsPending(false);
        // 팝업이 뜨기 전에 결과가 왔으면 단계 애니메이션 없이 바로 결과를 보여 준다
        if (!showPopupRef.current) setStage(3);
      })
      .catch((err) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 401) {
          router.push(toLoginHref());
          return;
        }
        setError(toMessage(err));
        setIsPending(false);
      });
    return () => {
      alive = false;
    };
  }, [id, router]);

  const steps: AnalysisStep[] = [
    { id: "input", title: "입력 조건 확인", description: "입력한 조건을 확인했습니다.", status: stage >= 1 ? "done" : "running" },
    {
      id: "data",
      title: "상권 데이터 확인 및 분석",
      description: "선택한 지역과 업종의 데이터를 분석하고 있습니다.",
      status: stage >= 2 ? "done" : stage >= 1 ? "running" : "waiting",
    },
    {
      id: "result",
      title: "결과 정리",
      description: "분석이 끝나면 결과를 보여드립니다.",
      status: stage >= 3 ? "done" : stage >= 2 ? "running" : "waiting",
    },
  ];

  const result = useMemo(
    () => (raw ? toForecastView(raw, { areaName, industry, industryCode }) : null),
    [raw, areaName, industry, industryCode],
  );

  // 단계가 다 체크될 때까지 로딩 창을 둔다 (오류면 바로 닫고 오류 화면을 보여 준다)
  // showPopup: 분석 중 팝업을 보여 줄지 (기다리는 동안 결과가 오면 false 인 채로 끝난다)
  return { isPending: (isPending || stage < 3) && !error, showPopup, steps, result, error };
}
