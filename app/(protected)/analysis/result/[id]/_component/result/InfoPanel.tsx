import type { InfoPanel as InfoPanelData, ReferenceSales, SimilarAreas } from "@/types/analysis";
import { formatKRW } from "../analysisResult.mapper";
import Card from "./Card";
import { SkeletonLines } from "../ResultSkeleton";

// 점수를 낼 수 없는 조합(noData)에서 점수 대신 보여주는 정보판.
// 값은 모델 예측이 아니라 최근 분기의 실제 데이터이거나 비슷한 상권 요약이다. 값이 null 이면 그 섹션은 숨긴다.

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;
const rate = (v: number | null | undefined) => (v == null ? "-" : `${v}%`);

type Tile = { label: string; value: string };

// 옅은 색 타일 3열
function TileGrid({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="grid auto-rows-fr grid-cols-3 gap-2.5 text-[14px] text-ink-500">
      {tiles.map((t) => (
        <div key={t.label} className="h-full space-y-1 rounded-2xl bg-point-blue-50 p-3.5">
          <p>{t.label}</p>
          <p className="text-base font-bold text-main-dark">{t.value}</p>
        </div>
      ))}
    </div>
  );
}

export function AreaProfileSection({ profile }: { profile: NonNullable<InfoPanelData["areaProfile"]> }) {
  const pop = profile.floatingPopulation;
  const tiles: Tile[] = [];
  if (pop?.total != null) tiles.push({ label: "유동인구", value: `${pop.total.toLocaleString()}명` });
  if (pop?.topAgeGroup) tiles.push({ label: "주요 연령대", value: `${pop.topAgeGroup.name} (${percent(pop.topAgeGroup.share)})` });
  if (pop?.busiestTimeBand)
    tiles.push({ label: "붐비는 시간대", value: `${pop.busiestTimeBand.name} (${percent(pop.busiestTimeBand.share)})` });
  if (pop?.weekendShare != null) tiles.push({ label: "주말 비중", value: percent(pop.weekendShare) });
  if (profile.operatingMonthsAvg != null)
    tiles.push({ label: "평균 운영 영업 개월", value: `${profile.operatingMonthsAvg}개월` });
  if (profile.closedMonthsAvg != null)
    tiles.push({ label: "평균 폐업 영업 개월", value: `${profile.closedMonthsAvg}개월` });

  const change = profile.changeIndicator;

  return (
    <Card title="상권 프로필 요약">
      {tiles.length > 0 && <TileGrid tiles={tiles} />}
    </Card>
  );
}

export function OtherIndustriesSection({ data }: { data: NonNullable<InfoPanelData["otherIndustries"]> }) {
  if (data.items.length === 0) return null;
  return (
    <Card title="이 상권의 다른 업종" sub={data.basis === "sales" ? "매출 순" : "점포 수 순"}>
      <ol className="divide-y divide-line rounded-2xl border border-line-light text-sm">
        {data.items.map((item, i) => (
          <li key={item.industryCode} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-5 shrink-0 text-[14px] font-bold text-ink-300">{i + 1}</span>
            <span className="min-w-0 flex-1 break-keep font-medium text-ink-900">{item.industryName ?? item.industryCode}</span>
            <span className="shrink-0 text-[14px] text-ink-500">
              점포 {item.storeCount ?? "-"}개 · 폐업률 {rate(item.closeRate)}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function SimilarAreasSection({ data }: { data: SimilarAreas }) {
  const s = data.summary;
  const tiles: Tile[] = [];
  if (s.closeRateAvg != null) tiles.push({ label: "평균 폐업률", value: rate(s.closeRateAvg) });
  if (s.storeCountMedian != null) tiles.push({ label: "점포 수 (중앙값)", value: `${s.storeCountMedian}개` });
  if (s.openRateAvg != null) tiles.push({ label: "평균 개업률", value: rate(s.openRateAvg) });
  if (s.franchiseShare != null) tiles.push({ label: "프랜차이즈 비중", value: percent(s.franchiseShare) });
  if (s.topCustomerAge) tiles.push({ label: "주 고객 연령대", value: `${s.topCustomerAge.name} (${percent(s.topCustomerAge.share)})` });
  if (s.topSalesTimeBand)
    tiles.push({ label: "매출 많은 시간대", value: `${s.topSalesTimeBand.name} (${percent(s.topSalesTimeBand.share)})` });
  if (s.femaleShare != null) tiles.push({ label: "여성 고객 비중", value: percent(s.femaleShare) });

  return (
    <Card title="선택한 상권과 유사한 상권 요약 분석" sub={`${s.count}곳 기준`}>
      {tiles.length > 0 && <TileGrid tiles={tiles} />}
      {data.top5.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-[14px] font-medium text-ink-500">가장 비슷한 상권 {data.top5.length}곳</p>
          <ul className="space-y-2">
            {data.top5.map((area) => (
              <li key={area.areaCode} className="rounded-2xl border border-line-light p-3 text-sm">
                <p className="font-bold text-ink-900">{area.areaName ?? area.areaCode}</p>
                <p className="mt-1 text-[14px] text-ink-500">
                  점포 {area.storeCount ?? "-"}개 · 폐업률 {rate(area.closeRate)}
                  {area.floatingPopulation != null && ` · 유동인구 ${area.floatingPopulation.toLocaleString()}명`}
                </p>
                {area.sales != null && (
                  <p className="mt-0.5 text-[14px] text-ink-500">분기 매출 합계 약 {formatKRW(area.sales)}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

interface InfoPanelProps {
  infoPanel?: InfoPanelData;
  referenceSales?: ReferenceSales;
  dataQuarterLabel: string;
  placeholder?: boolean;
}

export default function InfoPanel({ infoPanel, referenceSales, dataQuarterLabel, placeholder = false }: InfoPanelProps) {
  if (placeholder) {
    return (
      <div className="space-y-4">
        <Card title="상권 프로필 요약"><SkeletonLines lines={3} /></Card>
        <Card title="선택한 상권과 유사한 상권 요약 분석"><SkeletonLines lines={3} /></Card>
      </div>
    );
  }
  const hasAny = !!infoPanel?.areaProfile || !!infoPanel?.otherIndustries || !!infoPanel?.similarAreas || referenceSales?.median != null;
  if (!hasAny) return null;

  return (
    <div className="space-y-4">
      {infoPanel?.similarAreas && <SimilarAreasSection data={infoPanel.similarAreas} />}
      <p className="text-[14px] leading-relaxed text-ink-400">
        이 정보판의 값은 모델 예측이 아니라 최근 분기({dataQuarterLabel})의 실제 데이터 또는 비슷한 상권 요약입니다.
      </p>
    </div>
  );
}
