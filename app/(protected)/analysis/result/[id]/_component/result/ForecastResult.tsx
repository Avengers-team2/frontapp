import type { ForecastResultView } from "@/types/analysis-result";
import ScoreSummary from "../ScoreSummary";
import Card from "./Card";
import StoreCompetitionCard from "./StoreCompetitionCard";
import InfoPanel from "./InfoPanel";
import DataCharts from "./DataCharts";
import { AreaProfileSection, OtherIndustriesSection } from "./InfoPanel";
import type { StoresState } from "../useAreaStores";

interface ForecastResultProps {
  result: ForecastResultView;
  inputId?: string; // 분석 조건 id. 지원사업 페이지로 넘겨서 이 조건에 맞는 지원사업만 보여 준다
  stores?: StoresState; // 지금 점포 현황 (지도 마커와 같은 데이터)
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
        <p className="text-xs leading-relaxed text-ink-300">
          이 결과의 예측값은 이전 데이터로 미리 계산한 값이며, 실제 매출을 보장하지 않습니다.
        </p>
      </header>

      <ScoreSummary
        supportHref={inputId ? `/support?input_id=${encodeURIComponent(inputId)}` : undefined}
        totalScore={result.totalScore}
        scoreLabel="종합 점수"
        headline={result.headline}
        description={result.description}
        scoreItems={result.scoreItems}
      />

      <Card title="예측 매출">
        <div className="space-y-2">
          {result.predictedSales && (
            <p className="text-lg font-bold text-main-dark">{result.predictedSales}</p>
          )}
          <p className="text-sm text-ink-600">
            {result.peerAverage ? `주변 상권 평균: ${result.peerAverage}` : "주변 상권 데이터가 없습니다"}
          </p>
          <p className="text-sm text-ink-500">{result.combinationCount}개 조건 조합 기준</p>
        </div>
      </Card>

      <InfoPanel infoPanel={result.infoPanel} referenceSales={result.referenceSales} dataQuarterLabel={result.dataQuarterLabel} />

      {/* 지금 이 상권의 같은 업종 점포 현황 */}
      {stores && (stores.isLoading || stores.errorMessage || stores.data) && (
        <Card title="선택한 상권·업종과 비슷한 점포 현황">
          <StoreCompetitionCard stores={stores} />
        </Card>
      )}

      {/* 예전 그래프·표: 분석 결과 아래로 이어서 보여준다 */}
      <DataCharts
        c={result.charts}
        areaProfile={result.infoPanel?.areaProfile ? <AreaProfileSection profile={result.infoPanel.areaProfile} /> : undefined}
      />

      {/* 이 상권의 다른 업종: 결과 화면 맨 아래 */}
      {result.infoPanel?.otherIndustries && <OtherIndustriesSection data={result.infoPanel.otherIndustries} />}
    </div>
  );
}
