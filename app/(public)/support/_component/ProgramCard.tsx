import type { SupportProgram } from "@/api/support/support.api";

const GRADIENTS: [string, string][] = [
    ["#96BBAC", "#305591"],
    ["#A8D5CF", "#2BB3A3"],
    ["#B9C7E3", "#1F3A5F"],
    ["#C9D8B6", "#5B8C6A"],
    ["#E3D3B8", "#B07A4F"],
    ["#D7C4E2", "#6B5B95"],
    ["#F2C6B6", "#C96B5A"],
    ["#BFE0E8", "#3A7CA5"],
];

// 색 막의 진하기: cc = 80%. 숫자가 작을수록(a6 = 65%) 뒤의 사진이 더 비친다
const OVERLAY_ALPHA = "a6";

const pickGradient = (key: string) => {
    let hash = 0;
    for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const [from, to] = GRADIENTS[hash % GRADIENTS.length];
    return `linear-gradient(to bottom, ${from}${OVERLAY_ALPHA}, ${to}${OVERLAY_ALPHA})`;
};

// 카테고리 그룹(백엔드 category_group) → 배경 사진 (public/support). 그룹 값이 없거나 모르는 값이면 기타 사진
const GROUP_IMAGES: Record<string, string> = {
    FUNDING: "/support/support_img1.jpg",
    BUSINESS: "/support/support_img2.jpg",
    EDUCATION: "/support/support_img3.jpg",
    FACILITY: "/support/support_img4.jpg",
    EVENT: "/support/support_img5.jpg",
    MARKET: "/support/support_img6.jpg",
    TECH_HR: "/support/support_img7.jpg",
    ETC: "/support/support_img8.jpg",
};
const pickImage = (group: string | null) => GROUP_IMAGES[group ?? "ETC"] ?? GROUP_IMAGES.ETC;

const formatPeriod = (start: string | null, end: string | null) => {
    const f = (d: string | null) => (d ? d.slice(0, 10).replaceAll("-", ".") : "");
    if (!start && !end) return "상시 모집";
    return `${f(start)} - ${f(end)}`;
};

const DDAY_LIMIT = 7;

const ddayOf = (end: string | null) => {
    if (!end) return null;
    const today = new Date(new Date().toLocaleDateString("sv-SE")).getTime();
    const diff = Math.round((new Date(end.slice(0, 10)).getTime() - today) / 86400000);
    return diff >= 0 && diff <= DDAY_LIMIT ? diff : null;
};

type ProgramCardProps = {
    program: SupportProgram;
    bookmarked: boolean;
    onToggleBookmark: () => void;
};

export default function ProgramCard({ program, bookmarked, onToggleBookmark }: ProgramCardProps) {
    const background = pickGradient(`${program.source}:${program.sourceId}`);
    const image = pickImage(program.categoryGroup);
    const url = program.detailUrl;
    const dday = ddayOf(program.endDate);

    const openDetail = () => {
        if (url) window.open(url, "_blank", "noopener,noreferrer");
    };

    return (
        <article
            role={url ? "link" : undefined}
            tabIndex={url ? 0 : undefined}
            aria-label={url ? `${program.title} 공고 보기 (새 창)` : undefined}
            onClick={openDetail}
            onKeyDown={(e) => {
                if (e.key === "Enter") openDetail();
            }}
            className={`flex h-134.5 w-full flex-col overflow-hidden rounded-[40px] border border-line bg-white shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)] transition ${
                url ? "cursor-pointer hover:-translate-y-1 hover:shadow-[0px_12px_28px_0px_rgba(11,27,51,0.12)] focus-visible:outline-2 focus-visible:outline-sub" : ""
            }`}
        >
            <div className="relative flex h-56 shrink-0 flex-col items-center justify-center gap-2.5 overflow-hidden px-9">
                {/* 뒤에는 사진, 그 위에 카드 색을 반투명하게 얹는다 (사진이 없어도 색 배경은 그대로 나온다) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ backgroundImage: background }} />
                <div className="absolute inset-0 bg-black/10" />

                {dday !== null && (
                    <span
                        className={`relative inline-flex h-5.5 items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-bold text-white ${
                            dday === 0 ? "bg-danger" : "bg-main-dark/80"
                        }`}
                    >
                        {dday === 0 ? "D-DAY" : `D-${dday}`}
                    </span>
                )}
                <div className="relative flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex h-8.75 min-w-24 items-center justify-center whitespace-nowrap rounded-full bg-white/70 px-3.5 text-[15px] font-semibold text-ink-700">
                        {program.category ?? "기타"}
                    </span>
                    {program.matched &&
                        (program.matchReasons.length ? program.matchReasons : ["내 분석 관련"]).map((reason) => (
                            <span
                                key={reason}
                                className={`inline-flex h-8.75 items-center whitespace-nowrap rounded-full px-3.5 text-[15px] font-semibold text-white ${
                                    reason === "우리 동네" ? "bg-sub-700/85" : "bg-main/80"
                                }`}
                            >
                                {reason}
                            </span>
                        ))}
                </div>

                <ul className="relative flex flex-wrap justify-center gap-x-3 gap-y-1">
                    {program.tags.slice(0, 3).map((tag) => (
                        <li key={tag} className="whitespace-nowrap text-[15px] font-semibold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.35)]">
                            #{tag.replace(/\s+/g, "")}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="relative flex flex-1 flex-col px-9 pb-9 pt-7">
                <button
                    type="button"
                    aria-pressed={bookmarked}
                    aria-label={bookmarked ? "관심 해제" : "관심 등록"}
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggleBookmark();
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className={`absolute right-3 top-3 flex size-13 items-center justify-center rounded-xl text-[22px] font-bold ${
                        bookmarked
                            ? "bg-main-dark text-white shadow-[0px_6px_16px_0px_rgba(19,40,74,0.25)]"
                            : "border border-line bg-white text-ink-300 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                    }`}
                >
                    {bookmarked ? "★" : "☆"}
                </button>
                <p className="whitespace-nowrap text-[15px] text-ink-400">{formatPeriod(program.startDate, program.endDate)}</p>
                <h3 className="mt-4 line-clamp-2 break-keep text-[25px] font-bold leading-[1.4] text-ink-900">{program.title}</h3>
                <p className="mt-3 line-clamp-1 text-[18px] font-semibold text-sub-700">{program.organization ?? "기관 정보 없음"}</p>
                <p className="mt-4 line-clamp-2 text-[17px] leading-[1.6] text-ink-400">{program.summary}</p>
            </div>
        </article>
    );
}
