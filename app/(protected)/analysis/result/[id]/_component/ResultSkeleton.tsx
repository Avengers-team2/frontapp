// 결과 화면의 뼈대. 데이터가 없거나 계산이 실패했을 때 회색 틀만 보여 준다.
export default function ResultSkeleton() {
  return (
    <div aria-hidden className="space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-2/3 rounded bg-surface" />
        <div className="h-4 w-1/2 rounded bg-surface" />
      </div>

      <div className="flex items-center gap-5">
        <div className="size-28 shrink-0 rounded-full bg-surface" />
        <div className="flex-1 space-y-3">
          <div className="h-5 w-1/2 rounded bg-surface" />
          <div className="h-4 w-full rounded bg-surface" />
        </div>
      </div>

      <div className="space-y-4">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-1/3 rounded bg-surface" />
            <div className="h-2.5 w-full rounded-full bg-line-light" />
          </div>
        ))}
      </div>

      <div className="h-28 w-full rounded-xl bg-surface" />
      <div className="h-40 w-full rounded-xl bg-surface" />
    </div>
  );
}
