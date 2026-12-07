import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useInView } from "@/app/(protected)/report-job/_components/Reveal";
import ScoreRing from "./ScoreRing";
import ScoreGauge from "@/app/(protected)/report-job/_components/ScoreGauge";
import RadarChart from "./RadarChart";
import ScoreBar, { BAR_WIDTH } from "./ScoreBar";
import { DIVIDED } from "./result/Card";
import type { ScoreItem } from "@/types/analysis-result";

// 폐업 위험 배지 색
const RISK_BADGE = {
  safe: "bg-sub-50 text-sub-700",
  caution: "bg-warning/20 text-warning-text",
  warn: "bg-danger-bg text-danger-strong",
} as const;

interface ScoreSummaryProps {
  totalScore: number | null; // null 이면 "?"
  reliabilityLabel?: string;
  riskLabel?: string;
  riskTone?: "safe" | "caution" | "warn";
  description: string;
  scoreItems: ScoreItem[];
  rankPercent?: number; // 12 = 상위 12%
  footnote?: string; // 항목별 점수 아래 안내 문구
  afterHero?: ReactNode; // 종합 점수 동그라미 바로 아래에 넣을 내용
  itemExtras?: (item: ScoreItem) => ReactNode; // 항목 막대 아래에 덧붙일 내용 (없으면 null 을 돌려준다)
}

export default function ScoreSummary({
  totalScore,
  reliabilityLabel,
  riskLabel,
  riskTone = "warn",
  description,
  scoreItems,
  rankPercent,
  footnote,
  afterHero,
  itemExtras,
}: ScoreSummaryProps) {
  const { ref, inView } = useInView<HTMLDivElement>(0.25);
  const [openId, setOpenId] = useState<ScoreItem["id"] | null>(null);
  // 항목별로 몇 번 열었는지: 열 때마다 값이 올라가서 안의 그래프가 새로 그려진다
  const [runs, setRuns] = useState<Record<string, number>>({});
  const toggle = (id: ScoreItem["id"], isOpen: boolean) => {
    if (isOpen) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    setRuns((r) => ({ ...r, [id]: (r[id] ?? 0) + 1 }));
  };
  const { ref: heroRef, inView: heroInView } = useInView<HTMLDivElement>(0.3);

  // 가장 좋은 항목 / 보완이 필요한 항목 (점수가 있는 항목끼리)
  // 폐업 위험도는 점수가 아니라서 가장 좋은/보완 필요 항목 계산에서 뺀다
  const ranked = scoreItems.filter((item) => !item.excluded && !item.risk).sort((a, b) => b.score - a.score);
  const best = ranked.length >= 2 ? ranked[0] : undefined;
  const worst = ranked.length >= 2 && ranked[ranked.length - 1].score < 70 ? ranked[ranked.length - 1] : undefined;
  const position = rankPercent == null ? 0 : Math.min(100, Math.max(0, Math.round(100 - rankPercent)));

  return (
    <section className="space-y-4">
      <div ref={heroRef} className="space-y-4 border-t border-line pt-10 pb-10 print:break-inside-avoid">
        <div className="flex flex-col items-center gap-4">
          {/* 기획서 AI 분석 결과의 종합 점수 게이지와 같은 디자인. 점수가 없을 때는 기존 "?" 링을 보여 준다 */}
          {totalScore != null ? (
            // 게이지 원본은 430px 고정이라 줄여서 보여 준다 (레이아웃 칸은 줄인 크기로 잡는다)
            <div className="relative h-[258px] w-[258px]">
              <div className="absolute left-0 top-0 origin-top-left scale-[0.6]">
                <ScoreGauge score={totalScore} />
              </div>
            </div>
          ) : (
            <ScoreRing score={totalScore} label="종합 적합도" numberClassName="text-5xl" sizeClassName="size-36" />
          )}
          <div className="min-w-0 space-y-2 text-center">
            <div className="flex flex-wrap justify-center gap-1.5 text-[14px] font-bold">
              {reliabilityLabel && (
                <span className="rounded-full bg-sub-50 px-2.5 py-1 text-sub-700">{reliabilityLabel}</span>
              )}
              {riskLabel && (
                <span className={`rounded-full px-2.5 py-1 ${RISK_BADGE[riskTone]}`}>{riskLabel}</span>
              )}
            </div>
            {description && <p className="text-[14px] leading-relaxed text-ink-300">{description}</p>}
          </div>
        </div>

        {rankPercent != null && (
          <div className="space-y-2 rounded-2xl bg-point-blue-50 px-4 py-3">
            <p className="flex items-center justify-between text-[14px]">
              <span className="text-ink-700">이 업종에서 점수</span>
              <b className="text-point-blue">상위 {rankPercent}%</b>
            </p>
            <div className="mx-1.5 h-1.5 rounded-full bg-line">
              <div
                className={`relative h-full rounded-full bg-point-mint transition-[width] delay-300 duration-900 ease-[cubic-bezier(0.34,1.45,0.64,1)] motion-reduce:transition-none ${BAR_WIDTH[heroInView ? position : 0]}`}
              >
                <i className="absolute -right-1.5 -top-[3px] size-3 rounded-full border-2 border-point-mint bg-white" />
              </div>
            </div>
            <p aria-hidden className="flex justify-between text-[14px] text-ink-300">
              <span>하위</span>
              <span>상위</span>
            </p>
          </div>
        )}

        {(best || worst) && (
          <div className="grid grid-cols-2 gap-2.5">
            {best && (
              <div className="rounded-2xl bg-point-blue-50 px-4 py-3">
                <p className="text-[14px] text-point-blue">가장 좋은 항목</p>
                <p className="mt-0.5 text-sm font-bold text-main-dark">
                  {best.label.replace(/ \(.*\)$/, "")} · {Math.round(best.score)}점
                </p>
              </div>
            )}
            {worst && (
              <div className="rounded-2xl bg-danger-bg px-4 py-3">
                <p className="text-[14px] text-danger-strong">고려해야 할 항목</p>
                <p className="mt-0.5 text-sm font-bold text-main-dark">
                  {worst.label.replace(/ \(.*\)$/, "")} · {Math.round(worst.score)}점
                </p>
              </div>
            )}
          </div>
        )}

        {afterHero}
      </div>

      <div ref={ref} className="space-y-2 border-t border-line pt-10 pb-0 print:break-inside-avoid">
        <h3 className="text-[20px] font-bold tracking-tight text-main-dark">항목별 점수</h3>
        <RadarChart items={scoreItems} activeId={null} />
        <div className="-mx-2 divide-y divide-line-light border-t border-line-light">
          {scoreItems.map((item, index) => {
            // 연결된 그래프·데이터가 없는 항목은 아코디언 버튼도 만들지 않는다
            const extra = itemExtras?.(item) ?? null;
            const open = extra != null && openId === item.id;
            return (
              <div key={item.id}>
                <ScoreBar
                  label={item.label}
                  score={item.score}
                  tone={item.tone}
                  excluded={item.excluded}
                  detail={item.detail}
                  hint={item.hint}
                  risk={item.risk}
                  inView={inView}
                  index={index}
                />
                {extra != null && (
                  <>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => toggle(item.id, open)}
                      className="flex w-full items-center justify-center gap-1 pb-6 text-[14px] font-medium text-ink-500 hover:text-main-dark print:hidden"
                    >
                      {open ? "접기" : "자세히 보기"}
                      <ChevronDown aria-hidden className={`size-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                    </button>
                    {/* 높이를 0fr ↔ 1fr 로 바꿔 펼침/접힘을 스르륵 움직인다. 내용은 항상 붙어 있다 */}
                    <div
                      className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                      aria-hidden={!open}
                    >
                      <div className="min-h-0 overflow-hidden">
                        {/* 여백은 안쪽 칸에 둔다. 바깥(잘리는 칸)에 두면 접혀 있어도 여백만큼 남아 보인다 */}
                        {/* 열 때마다 다시 그려서 그래프 애니메이션이 처음부터 돌게 한다 */}
                        <div key={runs[item.id] ?? 0} className={`px-2 ${open ? "py-6" : ""}`}>
                          {extra}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
        {footnote && <p className="pt-1 text-[14px] leading-relaxed text-ink-300">{footnote}</p>}
      </div>
    </section>
  );
}
