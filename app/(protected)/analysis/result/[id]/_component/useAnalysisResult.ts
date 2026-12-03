"use client";

import { useEffect, useMemo, useState } from "react";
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

export function runOnce(id: string) {
  const done = finished.get(id);
  if (done) return Promise.resolve(done);
  let p = inflight.get(id);
  if (!p) {
    p = runAnalysis(id)
      .then((r) => {
        finished.set(id, r);
        return r;
      })
      .finally(() => inflight.delete(id));
    inflight.set(id, p);
  }
  return p;
}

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

  const [raw, setRaw] = useState<AnalysisRunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    let alive = true;
    runOnce(id)
      .then((data) => {
        if (!alive) return;
        setRaw(data);
        setIsPending(false);
        // /run 응답에 그래프 상세 값이 없으면 결과 엔드포인트에서 따로 받아 붙인다 (실패해도 화면은 그대로)
        if (!data.analysis_result_detail) {
          getAnalysisResultDetail(id)
            .then((r) => {
              if (alive && r.analysis_result_detail) {
                setRaw((prev) => (prev ? { ...prev, analysis_result_detail: r.analysis_result_detail } : prev));
              }
            })
            .catch(() => {});
        }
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
    { id: "input", title: "입력 조건 확인", description: "입력한 조건을 확인했습니다.", status: "done" },
    {
      id: "data",
      title: "상권 데이터 확인 및 분석",
      description: "선택한 지역과 업종의 데이터를 분석하고 있습니다.",
      status: isPending ? "running" : "done",
    },
    {
      id: "result",
      title: "결과 정리",
      description: "분석이 끝나면 결과를 보여드립니다.",
      status: isPending ? "waiting" : "done",
    },
  ];

  const result = useMemo(
    () => (raw ? toForecastView(raw, { areaName, industry, industryCode }) : null),
    [raw, areaName, industry, industryCode],
  );

  return { isPending, steps, result, error };
}
