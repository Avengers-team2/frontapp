import { useState } from "react";
import type { ForecastResultView, ScoreItem } from "@/types/analysis-result";
import { useInView } from "@/app/(protected)/report-job/_components/Reveal";
import ScoreSummary from "../ScoreSummary";
import Card from "./Card";
import StoreCompetitionCard from "./StoreCompetitionCard";
import InfoPanel from "./InfoPanel";
import DataCharts, {
  CompetitionBlock,
  CustomerBlock,
  FootTimeBlock,
  OpenCloseBlock,
  SalesBlock,
  SalesTrendBlock,
} from "./DataCharts";
import { AreaProfileSection, OtherIndustriesSection } from "./InfoPanel";
import type { StoresState } from "../useAreaStores";
import { SkeletonLines } from "../ResultSkeleton";

// 대체 상권 안내 문장. "선택한 상권"은 선택 상권 폴리곤 색(파랑), 대체 상권 이름은 주황 폴리곤 색으로 칠해서 어느 영역인지 보여 준다.
const SELECTED_CHIP = "bg-[rgba(127,216,204,0.45)] text-[#0B7468]";
const ALT_CHIP = "bg-[rgba(255,192,138,0.5)] text-[#B84A00]";
function SubstituteNote({ note, target }: { note: string; target: string | null }) {
  const idx = target ? note.indexOf(target) : -1;
  const box = "rounded-2xl bg-sub-50 px-4 py-3.5 text-center text-sm font-semibold leading-loose text-main-dark break-keep";
  if (!target || idx < 0) return <div className={box}>{note}</div>;
  const before = note.slice(0, idx);
  const after = note.slice(idx + target.length);
  const SELECTED = "선택한 상권";
  const selIdx = before.indexOf(SELECTED);
  return (
    <div className={box}>
      {selIdx >= 0 ? (
        <>
          {before.slice(0, selIdx)}
          <span className={`mx-0.5 my-1 inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 ${SELECTED_CHIP}`}>{SELECTED}</span>
          {before.slice(selIdx + SELECTED.length)}
        </>
      ) : (
        before
      )}
      <span className={`mx-0.5 my-1 inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 ${ALT_CHIP}`}>{target}</span>
      {after}
    </div>
  );
}

const NO_CALC = "계산할 수 없습니다";

// 금액 한 칸 (예측 매출 · 실제 매출 · 서울 평균 매출이 같은 모양을 쓴다. 디자인은 여기서만 바꾼다)
function MoneyBox({ label, value, note, tone = "blue" }: { label: string; value: string | null; note?: string | null; tone?: "blue" | "sub" }) {
  // 화면에 들어오면 형광펜이 그어지고, 칸에 마우스를 올리면 처음부터 다시 그어진다 (run 이 바뀌면 숫자 칸을 새로 그린다)
  const { ref, inView } = useInView<HTMLDivElement>(0.5);
  const [run, setRun] = useState(0);
  return (
    <div
      ref={ref}
      onMouseEnter={() => setRun((r) => r + 1)}
      className={`money-box space-y-1 rounded-2xl p-3.5 text-center ${inView ? "is-in" : ""} ${tone === "sub" ? "bg-sub-50" : "bg-point-blue-50"}`}
    >
      <style>{`
        /* 금액 숫자에 노란 형광펜이 왼쪽에서 오른쪽으로 그어지는 효과 */
        @keyframes money-highlight-draw {
          from { background-size: 0% 100%; }
          to { background-size: 100% 100%; }
        }
        .money-highlight {
          background-image: linear-gradient(transparent 58%, rgba(255, 224, 102, 0.75) 58%, rgba(255, 224, 102, 0.75) 92%, transparent 92%);
          background-repeat: no-repeat;
          background-size: 0% 100%;
        }
        .money-box.is-in .money-highlight {
          animation: money-highlight-draw 900ms cubic-bezier(0.22, 1, 0.36, 1) 200ms both;
        }
        @media (prefers-reduced-motion: reduce) {
          .money-highlight { background-size: 100% 100%; }
          .money-box.is-in .money-highlight { animation: none; }
        }
      `}</style>
      <p className="whitespace-pre-line text-[14px] text-ink-500">{label}</p>
      <p className="font-bold text-main-dark">
        {(value ?? "-").split(/([\d.,]+)/).map((part, i) =>
          /^[\d.,]+$/.test(part) ? (
            <span key={`${i}-${run}`} className="money-highlight text-[30px]">{part}</span>
          ) : (
            <span key={i} className="text-[20px]">{part}</span>
          ),
        )}
      </p>
      {note && <p className="text-[14px] leading-relaxed text-ink-500">{note}</p>}
    </div>
  );
}

interface ForecastResultProps {
  result: ForecastResultView;
  inputId?: string; // 분석 조건 id. 지원사업 페이지로 넘겨서 이 조건에 맞는 지원사업만 보여 준다
  stores?: StoresState; // 지금 점포 현황 (지도 마커와 같은 데이터)
  placeholder?: boolean; // 값이 없을 때: 같은 레이아웃을 회색 뼈대로 보여 준다
}

export default function ForecastResult({ result, inputId, stores, placeholder = false }: ForecastResultProps) {
  // 점수 항목별로 펼쳐 볼 그래프·데이터. 연결할 것이 없는 항목(예산 대비 비용 등)은 null 이라 버튼이 생기지 않는다.
  const footTime = <FootTimeBlock footTraffic={result.charts?.footTraffic ?? {}} />;
  const itemBlock = (item: ScoreItem) => {
    const name = item.label;
    if (name.startsWith("매출")) return <SalesBlock c={result.charts} />;
    if (name.startsWith("경쟁")) return <CompetitionBlock c={result.charts} />;
    if (name.startsWith("고객")) return <CustomerBlock c={result.charts} withFootAge />;
    if (name.startsWith("시간대")) return footTime;
    if (name.startsWith("폐업")) return <OpenCloseBlock c={result.charts} />;
    if (name.startsWith("상권 안정")) return <SalesTrendBlock inputId={inputId} />;
    return null;
  };
  const noSales = placeholder || result.noData; // 계산할 수 없을 때는 ? 로 두고 틀은 그대로 둔다
  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <p className="flex items-center gap-2 text-[14px] font-bold text-sub-600">
          <i aria-hidden className="size-2 rounded-full bg-point-mint ring-4 ring-point-mint/20" />
          <span className="ml-0.5">상권 분석 리포트</span>
        </p>
        <h2 className="text-[28px] font-bold leading-tight tracking-tight text-main-dark">
          {result.title || <span aria-hidden className="block h-7 w-2/3 rounded bg-surface" />}
        </h2>
        <p className="text-[14px] leading-relaxed text-ink-300">
          이전 데이터를 바탕으로 예측한 값이며, 실제 매출을 보장하지 않습니다.
        </p>
      </header>

      {result.substituteNote && <SubstituteNote note={result.substituteNote} target={result.substitutePhrase} />}

      {/* 예측 매출 카드: 종합 점수 동그라미 바로 아래에 붙인다 (상권 데이터가 없으면 단독으로 보여준다) */}
      {(() => {
        const forecastCard = (
          <Card title="예측 매출" inset>
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <MoneyBox
                  label={"3개월 예측 매출\n(2025년 4분기 데이터 기준)"}
                  value={result.noData ? result.seoulAverage?.sales ?? "?" : noSales ? "?" : result.predictedSales}
                  note={result.noData ? result.seoulAverage?.note ?? NO_CALC : noSales ? NO_CALC : result.predictedNote}
                />
                <MoneyBox label={"실제 매출\n(2025년 4분기)"} value={noSales ? "?" : result.actualSales} note={noSales ? NO_CALC : result.actualNote} tone="sub" />
              </div>
              {result.seoulRank && (
                <div className="flex items-center gap-3 rounded-2xl bg-sub-50 px-4 py-3.5">
                  <span className="shrink-0 rounded-lg bg-main-dark px-2.5 py-1 text-[14px] font-bold text-white">서울 순위</span>
                  <p className="text-sm font-semibold leading-relaxed text-main-dark">
                    {result.seoulRank.split(/(\d+위)/).map((part, i) =>
                      /^\d+위$/.test(part) ? (
                        <span key={i} className="text-[20px] font-bold text-point-blue">{part}</span>
                      ) : (
                        part
                      ),
                    )}
                  </p>
                </div>
              )}
            </div>
          </Card>
        );
        return result.noData ? (
          forecastCard
        ) : (
          <ScoreSummary
            totalScore={result.totalScore}
            description={result.description}
            scoreItems={result.scoreItems}
            afterHero={forecastCard}
            itemExtras={itemBlock}
          />
        );
      })()}

      <InfoPanel infoPanel={result.infoPanel} referenceSales={result.referenceSales} dataQuarterLabel={result.dataQuarterLabel} placeholder={placeholder} />

      {/* 지금 이 상권의 같은 업종 점포 현황 */}
      {placeholder ? (
        <Card title="선택한 상권·업종과 비슷한 점포 현황">
          <SkeletonLines lines={3} />
        </Card>
      ) : (
        stores && (stores.isLoading || stores.errorMessage || stores.data) && (
          <Card title="선택한 상권·업종과 비슷한 점포 현황">
            <StoreCompetitionCard stores={stores} />
          </Card>
        )
      )}

      {/* 예전 그래프·표: 분석 결과 아래로 이어서 보여준다 */}
      <DataCharts
        c={result.charts}
        inputId={inputId}
        footTime={result.noData ? footTime : undefined}
        moved={!result.noData}
        areaProfile={result.infoPanel?.areaProfile ? <AreaProfileSection profile={result.infoPanel.areaProfile} /> : undefined}
      />

      {/* 이 상권의 다른 업종: 결과 화면 맨 아래 */}
      {placeholder ? (
        <Card title="이 상권의 다른 업종">
          <SkeletonLines lines={4} />
        </Card>
      ) : (
        result.infoPanel?.otherIndustries && <OtherIndustriesSection data={result.infoPanel.otherIndustries} />
      )}
    </div>
  );
}
