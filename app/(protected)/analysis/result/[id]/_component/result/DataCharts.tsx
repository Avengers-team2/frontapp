"use client";

import { useEffect, useState } from "react";
import { getAnalysisInsights } from "@/api/analysis/analysis.api";
import { useInView } from "@/app/(protected)/report-job/_components/Reveal";
import type { ChartItem, DetailCharts, ResultStat, SalesTrendPoint, TrendPoint } from "@/types/analysis-result";
import { shortQuarter } from "../analysisResult.mapper";
import { BarList, ColumnChart, OpenCloseChart, SplitBar } from "./charts";
import Card from "./Card";
import { AgeSummary, FootHourSummary, OpenCloseSummary, SalesHourSummary, WeekdaySummary } from "./Summaries";
import { OPERATING_TIMES } from "@/app/(protected)/analysis/_component/analysis.data";

// 예전 결과 화면에서 분석 결과 아래로 주르륵 보여 주던 그래프·표 묶음.
function SentenceList({ items, row, marker }: { items: string[]; row: string; marker: string }) {
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-ink-800">
      {items.map((text, i) => (
        <li key={i} className={`flex gap-2.5 rounded-2xl px-4 py-3 ${row}`}>
          <span aria-hidden="true" className={`mt-2 size-1.5 shrink-0 rounded-full ${marker}`} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function SubTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[16px] font-bold text-main-dark">{children}</p>;
}


function StatCell({ stat }: { stat: { label: string; value: string; note?: string } }) {
  const tint = stat.label === "폐업 확률";

  return (
    <div className={`space-y-1 rounded-2xl p-3.5 ${tint ? "bg-sub-50" : "bg-point-blue-50"}`}>
      <p>{stat.label}</p>
      <p className="text-xl font-bold text-main-dark">{stat.value}</p>
      {stat.note && <p className={`font-bold ${tint ? "text-sub-700" : "text-point-blue"}`}>{stat.note}</p>}
    </div>
  );
}

// 통계 칸들 (2열)
function StatGrid({ stats }: { stats: { label: string; value: string; note?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 text-[14px] text-ink-500">
      {stats.map((stat) => (
        <StatCell key={stat.label} stat={stat} />
      ))}
    </div>
  );
}

const has = (items?: ChartItem[]) => !!items && items.length > 0;

// 값이 없을 때 쓰는 빈 자리 값: 같은 칸 수에 값만 0 이다. 막대는 0%라 비어 있고, 그래프 틀은 그대로 보인다.
const zeroed = (labels: string[]): ChartItem[] => labels.map((label) => ({ label, value: 0 }));
const WEEKDAY_LABELS = ["월", "화", "수", "목", "금", "토", "일"];
const AGE_LABELS = ["10대", "20대", "30대", "40대", "50대", "60대 이상"];
const GENDER_LABELS = ["남성", "여성"];
const EMPTY_TRENDS: TrendPoint[] = [1, 2, 3, 4].map(() => ({ quarter: "-", open: 0, close: 0 }));
const EMPTY_COMPETITION: ResultStat[] = [
  { label: "같은 업종 점포 수", value: "-" },
  { label: "유사 업종 점포 수", value: "-" },
];

// 예측 카드: 예측 매출과 같은 연령의 현재 매출을 나란히 보여 준다. 변화율은 이 카드 안에서만 보여 준다.

// 분기별 실제 매출 선그래프 (실제 분기 매출만 그린다)
const CHART = { w: 320, h: 150, left: 10, right: 10, top: 22, bottom: 26 };

function SalesTrendChart({ trend }: { trend: SalesTrendPoint[] }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.25);

  const values = trend.map((p) => p.sales);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = CHART.w - CHART.left - CHART.right;
  const innerH = CHART.h - CHART.top - CHART.bottom;
  const x = (i: number) => CHART.left + (innerW * i) / (trend.length - 1);
  const y = (v: number) => CHART.top + innerH - ((v - min) / span) * innerH;
  const pts = trend.map((p, i) => ({ ...p, cx: x(i), cy: y(p.sales) }));
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`).join(" ");

  return (
    <div ref={ref} className="space-y-2">
      {/* 데이터가 없으면 같은 높이의 빈 자리만 둔다. 관찰 대상(ref)은 항상 이 div 하나라서 데이터가 들어와도 애니메이션이 살아 있다 */}
      {trend.length < 2 ? <div className="h-[150px]" /> : (
      <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} className="w-full" role="img" aria-label="분기별 실제 매출 추이">
        <path
          d={d}
          pathLength={1}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={1}
          strokeDashoffset={inView ? 0 : 1}
          className="stroke-point-blue transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none"
        />
        {pts.map((p, i) => (
          <g key={`${p.quarter}-${i}`}>
            <circle
              cx={p.cx}
              cy={p.cy}
              r={3}
              strokeWidth="1.5"
              className={`fill-point-blue stroke-white transition-opacity duration-500 motion-reduce:transition-none ${inView ? "opacity-100" : "opacity-0"}`}
            />
            {((i % 2 === 0 && i !== pts.length - 2) || i === pts.length - 1) && (
              <text
                x={p.cx}
                y={CHART.h - 8}
                textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}
                className="fill-ink-400 text-[10px]"
              >
                {shortQuarter(p.quarter)}
              </text>
            )}
          </g>
        ))}
      </svg>
      )}
    </div>
  );
}

// 유동인구 시간대별 · 요일별 그래프와 요약 (점수 항목 "시간대" 아래에 넣는다)
export function FootTimeBlock({ footTraffic }: { footTraffic: NonNullable<DetailCharts["footTraffic"]> }) {
  const footHour = has(footTraffic.byHour) ? footTraffic.byHour! : zeroed(OPERATING_TIMES);
  const footWeekday = has(footTraffic.byWeekday) ? footTraffic.byWeekday! : zeroed(WEEKDAY_LABELS);

  return (
    <div className="space-y-10 pt-2">
      <div>
        <SubTitle>시간대별</SubTitle>
        <ColumnChart items={footHour} tone="foot" />
        {has(footTraffic.byHour) && <FootHourSummary items={footTraffic.byHour!} />}
      </div>
      <div>
        <SubTitle>요일별</SubTitle>
        <BarList items={footWeekday} tone="foot" />
        {has(footTraffic.byWeekday) && <WeekdaySummary items={footTraffic.byWeekday!} subject="유동인구" />}
      </div>
    </div>
  );
}

// 점수 항목 아래에 펼쳐 보여 주는 블록들 (ForecastResult 에서 항목과 짝지어 쓴다)
export function CompetitionBlock({ c }: { c: DetailCharts }) {
  return (
    <div>
      <SubTitle>경쟁 현황</SubTitle>
      <StatGrid stats={c.competition ?? EMPTY_COMPETITION} />
    </div>
  );
}

export function SalesBlock({ c }: { c: DetailCharts }) {
  const footTraffic: NonNullable<DetailCharts["footTraffic"]> = c.footTraffic ?? {};
  const weekday = has(c.salesByWeekday) ? c.salesByWeekday! : zeroed(WEEKDAY_LABELS);
  const hour = has(c.salesByHour) ? c.salesByHour! : zeroed(OPERATING_TIMES);
  return (
    <div>
      <div>
        <SubTitle>요일별 매출 비중</SubTitle>
        <BarList items={weekday} />
        {has(c.salesByWeekday) && <WeekdaySummary items={c.salesByWeekday!} subject="매출" />}
      </div>
      <div className="pt-10">
        <SubTitle>시간대별 매출 비중</SubTitle>
        <ColumnChart items={hour} />
        {has(c.salesByHour) && <SalesHourSummary items={c.salesByHour!} foot={footTraffic?.byHour} />}
      </div>
    </div>
  );
}

// withFootAge: 고객층 항목 아래에 유동인구 연령대 비중도 함께 보여 준다
export function CustomerBlock({ c, withFootAge = false }: { c: DetailCharts; withFootAge?: boolean }) {
  const age = has(c.customerByAge) ? c.customerByAge! : zeroed(AGE_LABELS);
  const gender = has(c.customerByGender) ? c.customerByGender! : zeroed(GENDER_LABELS);
  const footByAge = c.footTraffic?.byAge;
  const footAge = has(footByAge) ? footByAge! : zeroed(AGE_LABELS);
  return (
    <div>
      <div>
        <SubTitle>연령대별 손님 비중</SubTitle>
        <BarList items={age} />
        {has(c.customerByAge) && <AgeSummary items={c.customerByAge!} subject="손님" />}
      </div>
      <div className="pt-10">
        <SubTitle>성별 손님 비중</SubTitle>
        <SplitBar items={gender} />
      </div>
      {withFootAge && (
        <div className="pt-10">
          <SubTitle>유동인구 연령대별</SubTitle>
          <BarList items={footAge} tone="foot" />
          {has(footByAge) && <AgeSummary items={footByAge!} subject="유동인구" />}
        </div>
      )}
    </div>
  );
}

export function OpenCloseBlock({ c }: { c: DetailCharts }) {
  return (
    <div>
      <SubTitle>개업 · 폐업 추이 (최근 4분기)</SubTitle>
      <OpenCloseChart points={c.openCloseTrend ?? EMPTY_TRENDS} />
      {c.openCloseTrend && <OpenCloseSummary points={c.openCloseTrend} />}
    </div>
  );
}

// 분기별 매출 추이는 추가 정보(/insights)에서 따로 받는다
export function SalesTrendBlock({ inputId }: { inputId?: string }) {
  const [salesTrend, setSalesTrend] = useState<SalesTrendPoint[]>([]);
  useEffect(() => {
    if (!inputId) return;
    let alive = true;
    getAnalysisInsights(inputId)
      .then((r) => {
        if (alive) setSalesTrend((r.sales_trend ?? []).filter((p) => p.kind !== "predicted"));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [inputId]);

  return (
    <div>
      <SubTitle>매출 추이</SubTitle>
      <SalesTrendChart trend={salesTrend} />
    </div>
  );
}

// moved: 점수 항목 아래로 옮긴 카드(경쟁·매출·손님·추이·폐업)는 여기서 뺀다 (점수가 없을 때는 여기 그대로 둔다)
export default function DataCharts({
  c,
  areaProfile,
  inputId,
  footTime,
  moved = false,
}: {
  c: DetailCharts;
  areaProfile?: React.ReactNode;
  inputId?: string;
  footTime?: React.ReactNode;
  moved?: boolean;
}) {
  const footTraffic: NonNullable<DetailCharts["footTraffic"]> = c.footTraffic ?? {};
  const footAge = has(footTraffic.byAge) ? footTraffic.byAge! : zeroed(AGE_LABELS);

  return (
    <div className="space-y-4">
      {!moved && (
        <Card title="경쟁 현황">
          <CompetitionBlock c={c} />
        </Card>
      )}

      {areaProfile}

      {!moved && (
        <Card title="매출 분석">
          <SalesBlock c={c} />
        </Card>
      )}

      {!moved && (
        <Card title="손님 구성">
          <CustomerBlock c={c} />
        </Card>
      )}

      {/* 유동인구 카드는 점수가 없을 때만 여기 둔다 (있으면 고객층·시간대 항목 아래로 갔다) */}
      {!moved && (
        <Card title="유동인구">
          <div>
            <SubTitle>연령대별</SubTitle>
            <BarList items={footAge} tone="foot" />
            {has(footTraffic.byAge) && <AgeSummary items={footTraffic.byAge!} subject="유동인구" />}
          </div>
          {footTime && <div className="pt-2">{footTime}</div>}
        </Card>
      )}

      {!moved && (
        <Card title="매출 추이">
          <SalesTrendBlock inputId={inputId} />
        </Card>
      )}

      {!moved && (
        <Card title="개업 · 폐업 추이 (최근 4분기)">
          <OpenCloseBlock c={c} />
        </Card>
      )}

      <Card title="위험 요인">
        {/* 위험 요인이 없으면 같은 모양의 한 줄로 안내한다 */}
        <SentenceList items={c.risks.length > 0 ? c.risks : ["특수한 위험 요인이 없습니다."]} row="bg-danger-bg/50" marker="bg-danger-strong" />
      </Card>

      <Card title="개선 방향">
        <SentenceList items={c.improvements} row="bg-sub-50" marker="bg-sub-700" />
      </Card>
    </div>
  );
}
