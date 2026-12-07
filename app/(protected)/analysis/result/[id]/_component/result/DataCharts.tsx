"use client";

import { useEffect, useRef, useState } from "react";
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
  return <p className="mb-3 text-sm font-bold text-main-dark">{children}</p>;
}

// 주행 거리계 숫자: 자리마다 0~9가 두 번 쌓인 띠(20칸)를 굴려 제 숫자에서 멈춘다.
// Tailwind는 클래스를 문자열 그대로 찾기 때문에, 칸 위치(0~19)와 자리별 지연은 미리 적어 둔 표에서 고른다.
const STRIP_DIGITS = [...Array(20)].map((_, i) => i % 10);
const STRIP_SHIFT = [
  "translate-y-0",
  "-translate-y-[5%]",
  "-translate-y-[10%]",
  "-translate-y-[15%]",
  "-translate-y-[20%]",
  "-translate-y-[25%]",
  "-translate-y-[30%]",
  "-translate-y-[35%]",
  "-translate-y-[40%]",
  "-translate-y-[45%]",
  "-translate-y-[50%]",
  "-translate-y-[55%]",
  "-translate-y-[60%]",
  "-translate-y-[65%]",
  "-translate-y-[70%]",
  "-translate-y-[75%]",
  "-translate-y-[80%]",
  "-translate-y-[85%]",
  "-translate-y-[90%]",
  "-translate-y-[95%]",
];
const STRIP_DELAY = [
  "delay-0",
  "delay-[70ms]",
  "delay-[140ms]",
  "delay-[210ms]",
  "delay-[280ms]",
  "delay-[350ms]",
  "delay-[420ms]",
  "delay-[490ms]",
];

// start: 굴리기 시작할 칸. 처음엔 0칸(숫자 0), 다시 굴릴 땐 제 숫자 칸에서 출발한다.
function OdometerDigit({ digit, order, start, go }: { digit: number; order: number; start: number; go: boolean }) {
  const [rolled, setRolled] = useState(false);

  // 첫 모습(start 칸)이 먼저 그려진 뒤에 이동해야 전환이 걸린다. 그래서 프레임을 두 번 기다린다.
  useEffect(() => {
    if (!go) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setRolled(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [go]);

  const shift = STRIP_SHIFT[rolled ? digit + 10 : start];
  const delay = STRIP_DELAY[Math.min(order, STRIP_DELAY.length - 1)];

  return (
    <span className="block h-7 overflow-hidden">
      <span
        className={`flex flex-col transition-transform duration-1300 ease-[cubic-bezier(0.25,1.12,0.4,1)] motion-reduce:transition-none ${shift} ${delay}`}
      >
        {STRIP_DIGITS.map((d, i) => (
          <b key={i} className="block h-7 text-center font-bold leading-7">
            {d}
          </b>
        ))}
      </span>
    </span>
  );
}

// 숫자가 아닌 글자(쉼표, 점, %, 단위)는 그대로 두고, 숫자 자리만 굴린다.
function OdometerValue({ value, go, replay }: { value: string; go: boolean; replay: number }) {
  let order = 0;
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="flex h-7 items-center tabular-nums">
        {value.split("").map((ch, i) =>
          /\d/.test(ch) ? (
            <OdometerDigit
              key={`${replay}-${i}`}
              digit={Number(ch)}
              order={order++}
              start={replay === 0 ? 0 : Number(ch)}
              go={go}
            />
          ) : (
            <i key={`${replay}-${i}`} className="not-italic">
              {ch}
            </i>
          )
        )}
      </span>
    </>
  );
}

function StatCell({ stat, inView }: { stat: { label: string; value: string; note?: string }; inView: boolean }) {
  const [replay, setReplay] = useState(0);
  const lastRoll = useRef(0);
  const tint = stat.label === "폐업 확률";

  // 포인터를 올리면 한 바퀴 더 굴린다 (굴러가는 중에는 무시)
  const handleEnter = () => {
    if (!inView || Date.now() - lastRoll.current < 900) return;
    lastRoll.current = Date.now();
    setReplay((n) => n + 1);
  };

  return (
    <div className={`space-y-1 rounded-2xl p-3.5 ${tint ? "bg-sub-50" : "bg-point-blue-50"}`} onPointerEnter={handleEnter}>
      <p>{stat.label}</p>
      <p className="text-xl font-bold text-main-dark">
        <OdometerValue value={stat.value} go={inView} replay={replay} />
      </p>
      {stat.note && <p className={`font-bold ${tint ? "text-sub-700" : "text-point-blue"}`}>{stat.note}</p>}
    </div>
  );
}

// 통계 칸들 (3열). 화면에 들어오면 숫자가 굴러간다.
function StatGrid({ stats }: { stats: { label: string; value: string; note?: string }[] }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.4);

  return (
    <div ref={ref} className="grid grid-cols-2 gap-2.5 text-xs text-ink-500">
      {stats.map((stat) => (
        <StatCell key={stat.label} stat={stat} inView={inView} />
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
                className="fill-ink-400 text-[9px]"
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

export default function DataCharts({ c, areaProfile, inputId }: { c: DetailCharts; areaProfile?: React.ReactNode; inputId?: string }) {
  // 분기별 매출 추이는 추가 정보(/insights)에서 따로 받는다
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

  const footTraffic: NonNullable<DetailCharts["footTraffic"]> = c.footTraffic ?? {};
  const weekday = has(c.salesByWeekday) ? c.salesByWeekday! : zeroed(WEEKDAY_LABELS);
  const hour = has(c.salesByHour) ? c.salesByHour! : zeroed(OPERATING_TIMES);
  const age = has(c.customerByAge) ? c.customerByAge! : zeroed(AGE_LABELS);
  const gender = has(c.customerByGender) ? c.customerByGender! : zeroed(GENDER_LABELS);
  const footAge = has(footTraffic.byAge) ? footTraffic.byAge! : zeroed(AGE_LABELS);
  const footHour = has(footTraffic.byHour) ? footTraffic.byHour! : zeroed(OPERATING_TIMES);
  const footWeekday = has(footTraffic.byWeekday) ? footTraffic.byWeekday! : zeroed(WEEKDAY_LABELS);

  return (
    <div className="space-y-4">
      <Card title="경쟁 현황">
        <StatGrid stats={c.competition ?? EMPTY_COMPETITION} />
      </Card>

      {areaProfile}

      <Card title="매출 분석">
        <div>
          <SubTitle>요일별 매출 비중</SubTitle>
          <BarList items={weekday} />
          {has(c.salesByWeekday) && <WeekdaySummary items={c.salesByWeekday!} subject="매출" />}
        </div>
        <div className="pt-2">
          <SubTitle>시간대별 매출 비중</SubTitle>
          <ColumnChart items={hour} />
          {has(c.salesByHour) && <SalesHourSummary items={c.salesByHour!} foot={footTraffic?.byHour} />}
        </div>
      </Card>

      <Card title="손님 구성">
        <div>
          <SubTitle>연령대별 손님 비중</SubTitle>
          <BarList items={age} />
          {has(c.customerByAge) && <AgeSummary items={c.customerByAge!} subject="손님" />}
        </div>
        <div className="pt-2">
          <SubTitle>성별 손님 비중</SubTitle>
          <SplitBar items={gender} />
        </div>
      </Card>

      <Card title="유동인구">
        <div>
          <SubTitle>연령대별</SubTitle>
          <BarList items={footAge} tone="foot" />
          {has(footTraffic.byAge) && <AgeSummary items={footTraffic.byAge!} subject="유동인구" />}
        </div>
        <div className="pt-2">
          <SubTitle>시간대별</SubTitle>
          <ColumnChart items={footHour} tone="foot" />
          {has(footTraffic.byHour) && <FootHourSummary items={footTraffic.byHour!} />}
        </div>
        <div className="pt-2">
          <SubTitle>요일별</SubTitle>
          <BarList items={footWeekday} tone="foot" />
          {has(footTraffic.byWeekday) && <WeekdaySummary items={footTraffic.byWeekday!} subject="유동인구" />}
        </div>
      </Card>

      <Card title="매출 추이">
        <SalesTrendChart trend={salesTrend} />
      </Card>

      <Card title="개업 · 폐업 추이 (최근 4분기)">
        <OpenCloseChart points={c.openCloseTrend ?? EMPTY_TRENDS} />
        {c.openCloseTrend && <OpenCloseSummary points={c.openCloseTrend} />}
      </Card>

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
