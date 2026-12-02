import Link from "next/link";
import type { ForecastResultView, ItemScoreCard } from "@/types/analysis-result";
import Card from "./Card";
import StoreCompetitionCard from "./StoreCompetitionCard";
import type { StoresState } from "../useAreaStores";

interface ForecastResultProps {
  result: ForecastResultView;
  inputId?: string; // 분석 조건 id. 지원사업 페이지로 넘겨서 이 조건에 맞는 지원사업만 보여 준다
  stores?: StoresState; // 지금 점포 현황 (지도 마커와 같은 데이터)
}

// 항목별 점수 카드 한 장. 점수가 있으면 점수·근거, 없으면 사유를 보여 준다.
function ItemCard({ item }: { item: ItemScoreCard }) {
  return (
    <li className="space-y-1.5 rounded-2xl bg-point-blue-50 p-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-bold text-main-dark">{item.name}</p>
        <p className="text-lg font-bold text-main-dark">
          {item.score != null ? `${item.score}점` : <span className="text-sm font-semibold text-ink-400">{item.reason ?? "-"}</span>}
        </p>
      </div>
      {item.score != null && item.basis && <p className="text-xs leading-relaxed text-ink-600">{item.basis}</p>}
    </li>
  );
}

export default function ForecastResult({ result, inputId, stores }: ForecastResultProps) {
  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <p className="flex items-center gap-2 text-xs font-bold text-sub-600">
          <i aria-hidden className="size-2 rounded-full bg-point-mint ring-4 ring-point-mint/20" />
          <span className="ml-0.5">상권 분석 리포트</span>
        </p>
        <h2 className="text-[28px] font-bold leading-tight tracking-tight text-main-dark">{result.title}</h2>
        {/* 상단: "2026년 1분기 최신 예측 (기준 데이터: 2025년 4분기)" */}
        {result.forecastLabel && <p className="text-sm font-semibold text-ink-700">{result.forecastLabel}</p>}
        <p className="text-xs leading-relaxed text-ink-300">
          이 결과의 예측값은 이전 데이터로 미리 계산한 값이며, 실제 매출을 보장하지 않습니다.
        </p>
      </header>

      <Card title="예측 매출">
        <div className="space-y-2">
          {result.predictedSales && (
            <p className="text-lg font-bold text-main-dark">예상 매출: {result.predictedSales}원</p>
          )}
          <p className="text-sm text-ink-600">
            {result.peerAverage ? `주변 상권 평균: ${result.peerAverage}원` : "주변 상권 데이터가 없습니다"}
          </p>
          <p className="text-sm text-ink-500">{result.combinationCount}개 조건 조합 기준</p>
        </div>
      </Card>

      {result.itemScores.length > 0 && (
        <Card title="항목별 점수">
          <ul className="grid gap-2.5">
            {result.itemScores.map((item) => (
              <ItemCard key={item.name} item={item} />
            ))}
          </ul>
        </Card>
      )}

      <Card title="종합 점수">
          <p className="text-sm text-ink-500">
            {result.totalScore != null ? <span className="text-lg font-bold text-main-dark">{result.totalScore}점</span> : "준비 중"}
          </p>
      </Card>

      {/* 지금 이 상권의 같은 업종 점포 현황 */}
      {stores && (stores.isLoading || stores.errorMessage || stores.data) && (
        <Card title="선택한 상권·업종과 비슷한 점포 현황">
          <StoreCompetitionCard stores={stores} />
        </Card>
      )}

      {inputId && (
        <div className="pt-2">
          <Link
            href={`/support?input_id=${encodeURIComponent(inputId)}`}
            className="inline-flex rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-surface"
          >
            이 조건에 맞는 지원사업 보기
          </Link>
        </div>
      )}
    </div>
  );
}
