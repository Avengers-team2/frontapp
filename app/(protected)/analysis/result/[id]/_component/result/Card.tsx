// 결과 화면의 공통 구획. 박스 없이 위쪽 구분선으로만 항목을 나눈다.
export const DIVIDED = "border-t border-line pt-10 pb-10 print:break-inside-avoid";

// inset: 이미 구분선·여백이 있는 상자(종합 점수 영역) 안에 들어갈 때 쓴다. 구분선과 아래 여백을 빼서 겹치지 않게 한다
export default function Card({ title, sub, children, inset = false }: { title: string; sub?: string; children: React.ReactNode; inset?: boolean }) {
  return (
    <section className={inset ? "space-y-4 pt-6" : `space-y-4 ${DIVIDED}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-[20px] font-bold tracking-tight text-main-dark">{title}</h3>
        {sub && <span className="text-[14px] text-ink-300">{sub}</span>}
      </div>
      {children}
    </section>
  );
}
