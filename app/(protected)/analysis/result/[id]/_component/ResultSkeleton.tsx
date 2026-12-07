// 값이 아직 없는 자리에 보여 주는 회색 줄. 실제 카드 안에 넣어서 원래 레이아웃의 뼈대를 그대로 유지한다.
export function SkeletonLines({ lines = 2 }: { lines?: number }) {
  return (
    <div aria-hidden className="space-y-2.5">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={`h-4 rounded bg-surface ${i === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}
