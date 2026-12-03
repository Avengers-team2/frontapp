"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { FORM_BATCH_KEY, type AnalysisBatchItem } from "@/app/(protected)/analysis/_component/analysis.data";
import { runOnce } from "./useAnalysisResult";

// 한 번에 만든 분석들(탭). 이 화면의 분석이 목록에 없으면 탭을 보이지 않는다.
const EMPTY: AnalysisBatchItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedList: AnalysisBatchItem[] = EMPTY;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

// sessionStorage 값이 바뀔 때만 새 배열을 만든다 (렌더마다 새 객체가 생기지 않도록)
function getSnapshot(): AnalysisBatchItem[] {
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(FORM_BATCH_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const list = raw ? JSON.parse(raw) : [];
    cachedList = Array.isArray(list) ? list : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

function writeBatch(list: AnalysisBatchItem[]) {
  try {
    sessionStorage.setItem(FORM_BATCH_KEY, JSON.stringify(list));
  } catch {
    // 저장 실패해도 화면에서는 빠진다
  }
  listeners.forEach((l) => l());
}

export function useAnalysisBatch(id: string) {
  const all = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const items = all.some((x) => x.id === id) ? all : EMPTY;
  const [scores, setScores] = useState<Record<string, number | null>>({});

  // 탭마다 종합 점수를 가져온다 (실패하면 "?")
  useEffect(() => {
    let alive = true;
    items.forEach((item) => {
      runOnce(item.id)
        .then((r) => {
          if (alive) setScores((prev) => ({ ...prev, [item.id]: r.점수 ?? null }));
        })
        .catch(() => {});
    });
    return () => {
      alive = false;
    };
  }, [items]);

  const removeItem = (target: string) => {
    writeBatch(all.filter((x) => x.id !== target));
  };

  return { items, scores, removeItem };
}
