"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "@/app/(protected)/report-job/_components/Reveal";
import type { ChartItem, DetailCharts, ResultStat } from "@/types/analysis-result";
import { BarList, ColumnChart, OpenCloseChart, SplitBar } from "./charts";
import Card from "./Card";
import { AgeSummary, FootHourSummary, OpenCloseSummary, SalesHourSummary, WeekdaySummary } from "./Summaries";

// 데이터가 없으면 카드 뼈대만 보여 준다.
function Skeleton() {
  return <div aria-hidden className="h-24 animate-pulse rounded-xl bg-surface" />;
}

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

// 예측 카드: 예측 매출과 같은 연령의 현재 매출을 나란히 보여 준다. 변화율은 이 카드 안에서만 보여 준다.

export default function DataCharts({ c, areaProfile }: { c: DetailCharts; areaProfile?: React.ReactNode }) {
  const footTraffic: NonNullable<DetailCharts["footTraffic"]> = c.footTraffic ?? {};
  const hasSales = has(c.salesByWeekday) || has(c.salesByHour);
  const hasCustomer = has(c.customerByAge) || has(c.customerByGender);
  const hasFoot = !!footTraffic && (has(footTraffic.byAge) || has(footTraffic.byHour) || has(footTraffic.byWeekday));

  return (
    <div className="space-y-4">
      {(
        <Card title="경쟁 현황">
          {!c.competition && <Skeleton />}
          <StatGrid stats={c.competition ?? []} />
        </Card>
      )}

      {areaProfile}

      {(
        <Card title="매출 분석">
          {!hasSales && <Skeleton />}
          {has(c.salesByWeekday) && (
            <div>
              <SubTitle>요일별 매출 비중</SubTitle>
              <BarList items={c.salesByWeekday!} />
              <WeekdaySummary items={c.salesByWeekday!} subject="매출" />
            </div>
          )}
          {has(c.salesByHour) && (
            <div className="pt-2">
              <SubTitle>시간대별 매출 비중</SubTitle>
              <ColumnChart items={c.salesByHour!} />
              <SalesHourSummary items={c.salesByHour!} foot={footTraffic?.byHour} />
            </div>
          )}
        </Card>
      )}

      {(
        <Card title="손님 구성">
          {!hasCustomer && <Skeleton />}
          {has(c.customerByAge) && (
            <div>
              <SubTitle>연령대별 손님 비중</SubTitle>
              <BarList items={c.customerByAge!} />
              <AgeSummary items={c.customerByAge!} subject="손님" />
            </div>
          )}
          {has(c.customerByGender) && (
            <div className="pt-2">
              <SubTitle>성별 손님 비중</SubTitle>
              <SplitBar items={c.customerByGender!} />
            </div>
          )}
        </Card>
      )}

      {(
        <Card title="유동인구">
          {!hasFoot && <Skeleton />}
          {has(footTraffic.byAge) && (
            <div>
              <SubTitle>연령대별</SubTitle>
              <BarList items={footTraffic.byAge!} tone="foot" />
              <AgeSummary items={footTraffic.byAge!} subject="유동인구" />
            </div>
          )}
          {has(footTraffic.byHour) && (
            <div className="pt-2">
              <SubTitle>시간대별</SubTitle>
              <ColumnChart items={footTraffic.byHour!} tone="foot" />
              <FootHourSummary items={footTraffic.byHour!} />
            </div>
          )}
          {has(footTraffic.byWeekday) && (
            <div className="pt-2">
              <SubTitle>요일별</SubTitle>
              <BarList items={footTraffic.byWeekday!} tone="foot" />
              <WeekdaySummary items={footTraffic.byWeekday!} subject="유동인구" />
            </div>
          )}
        </Card>
      )}

      {(
        <Card title="개업 · 폐업 추이 (최근 4분기)">
          {!c.openCloseTrend && <Skeleton />}
          <OpenCloseChart points={c.openCloseTrend ?? []} />
          <OpenCloseSummary points={c.openCloseTrend ?? []} />
        </Card>
      )}

      {(
        <Card title="위험 요인">
          {c.risks.length === 0 && <Skeleton />}
          <SentenceList items={c.risks} row="bg-danger-bg/50" marker="bg-danger-strong" />
        </Card>
      )}

      {(
        <Card title="개선 방향">
          {c.improvements.length === 0 && <Skeleton />}
          <SentenceList items={c.improvements} row="bg-sub-50" marker="bg-sub-700" />
        </Card>
      )}
    </div>
  );
}
