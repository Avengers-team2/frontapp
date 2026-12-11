import ModalShell from "./ModalShell";

type Props = {
    onClose: () => void;
};

// AI가 채점하는 6개 항목 + 재무 표 (백엔드 검토 기준과 같은 순서)
const CHECKLIST = [
    { title: "사업 아이템 및 차별성", desc: "무엇을 팔고, 경쟁 업체와 무엇이 다른지" },
    { title: "시장성 및 고객 분석", desc: "주요 고객, 상권 특징, 직접 조사한 수요 근거" },
    { title: "사업 모델 및 수익성", desc: "객단가 × 하루 고객 × 영업일 = 월 매출,\n운영 비용 표" },
    { title: "마케팅 전략", desc: "시기별 홍보 방법과 예산, 숫자로 된 목표" },
    { title: "운영 및 실행 계획", desc: "영업시간, 인력, 오픈까지의 일정" },
    { title: "위험 관리", desc: "생길 수 있는 위험과 대비책" },
];

// public/report-job 안의 파일 (download 속성에 내려받을 때의 파일 이름)
const FILES = [
    { href: "/report-job/startfit_plan_template.docx", name: "StartFit_사업계획서_양식.docx", label: "빈 양식 내려받기", sub: "DOCX · 장별 표 · 계산식 · AI 검토 포인트" },
    { href: "/report-job/startfit_plan_example.pdf", name: "StartFit_사업계획서_작성예시.pdf", label: "작성 예시 보기", sub: "PDF · 모아키친 생면 파스타 예시" },
    { href: "/report-job/startfit_plan_example.docx", name: "StartFit_사업계획서_작성예시.docx", label: "작성 예시 내려받기 (Word)", sub: "DOCX · 같은 예시를 Word에서 열어 보고 고칠 수 있어요", wide: true },
];

export default function PlanGuideModal({ onClose }: Props) {
    return (
        <ModalShell onClose={onClose}>
            <div className="w-[684px] p-[36px] rounded-[18px] bg-white shadow-[0_30px_80px_rgba(7,16,31,0.3)]">
                {/* 상단 */}
                <div className="flex items-center gap-[22px]">
                    <div className="shrink-0 flex items-center justify-center w-[58px] h-[58px] rounded-[16px] bg-[#eaf8f6]">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0b7468" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                            <path d="M14 3v5h5M9 13h6M9 17h4" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-[26px] font-bold leading-[1.5] text-[#111]">이렇게 쓰면 정확하게 검토돼요</p>
                        <p className="text-[16px] leading-[1.5] text-[#6b6b6b]">AI는 아래 6개 항목과 재무 숫자를 기준으로 검토해요.</p>
                    </div>
                </div>

                <div className="mt-[26px] h-[1.2px] bg-[#e6ebf1]" />

                {/* 체크리스트 */}
                <ul className="mt-[16px] grid grid-cols-2 gap-x-[18px]">
                    {CHECKLIST.map((item, i) => (
                        <li key={item.title} className="flex gap-[12px] py-[12px] border-b-[1.2px] border-[#eef1f4]">
                            <span className="shrink-0 flex items-center justify-center w-[24px] h-[24px] rounded-full bg-[#eaf8f6] text-[13px] font-bold text-[#0b7468]">
                                {i + 1}
                            </span>
                            <div>
                                <p className="text-[14px] font-semibold leading-[1.5] text-[#111]">{item.title}</p>
                                <p className="mt-[2px] text-[13px] leading-[1.5] whitespace-pre-line text-[#6b6b6b]">{item.desc}</p>
                            </div>
                        </li>
                    ))}
                </ul>

                {/* 꼭 지켜야 하는 조건 */}
                <p className="mt-[18px] text-[13px] leading-[1.6] text-[#6b6b6b]">
                    10MB 이하의 PDF·DOCX·PNG·JPG 사업계획서만 검토할 수 있어요. 글자를 읽을 수 없는 흐린 이미지는 제외돼요.
                    <br />
                    검토 보고서나 이력서처럼 사업계획서가 아닌 문서는 검토되지 않아요.
                </p>

                {/* 양식 · 예시 내려받기 */}
                <div className="mt-[22px] grid grid-cols-2 gap-[12px]">
                    {FILES.map((file) => (
                        <a
                            key={file.href}
                            href={file.href}
                            download={file.name}
                            className={`group flex items-center justify-between h-[66px] px-[18px] rounded-[10px] border border-[#e3e8ef] bg-white shadow-[0_4px_14px_rgba(11,27,51,0.05)] transition-colors hover:bg-[#f7f9fb] ${"wide" in file && file.wide ? "col-span-2" : ""}`}
                        >
                            <div>
                                <p className="text-[14px] font-semibold leading-[1.5] text-[#111]">{file.label}</p>
                                <p className="text-[13px] leading-[1.5] text-[#8a94a6]">{file.sub}</p>
                            </div>
                            <span className="flex items-center justify-center w-[34px] h-[34px] rounded-full bg-[#eaf8f6] text-[#0b7468] transition-colors group-hover:bg-[#0b7468] group-hover:text-white">
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden
    >
        <path
            d="M12 4v11M7 10l5 5 5-5"
            className="transition-transform duration-300 group-hover:translate-y-[2px] motion-reduce:transition-none"
        />
        <path d="M5 20h14" />
    </svg>
</span>
                        </a>
                    ))}
                </div>

                {/* 닫기 */}
                <div className="mt-[24px] flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-[24px] h-[50px] rounded-full bg-[#13284a] text-[14px] font-bold text-white cursor-pointer transition-colors hover:bg-[#1d3a66]"
                    >
                        확인했어요
                    </button>
                </div>
            </div>
        </ModalShell>
    );
}
