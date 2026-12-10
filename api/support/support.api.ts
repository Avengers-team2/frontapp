export type SupportProgram = {
    source: string;
    sourceId: string;
    title: string;
    organization: string | null;
    category: string | null;
    categoryGroup: string | null; // 카테고리 그룹 (FUNDING·BUSINESS·EDUCATION·FACILITY·EVENT·MARKET·TECH_HR·ETC)
    summary: string | null;
    startDate: string | null;
    endDate: string | null;
    tags: string[];
    detailUrl: string | null;
    matched: boolean;
    matchReasons: string[];
};

type SupportProgramResponse = {
    source: string;
    source_id: string;
    title: string;
    organization: string | null;
    category: string | null;
    category_group?: string | null;
    summary: string | null;
    start_date: string | null;
    end_date: string | null;
    tags: string[];
    detail_url: string | null;
    matched: boolean;
    match_reasons?: string[];
};

type MyAnalysisResponse = {
    input_id: number;
    label: string;
    summary: string;
};

export type SearchScope = "title" | "organization";

export type BusinessStage = "preparing" | "operating";

export type MyAnalysisOption = {
    inputId: number;
    label: string;
    summary: string;
};

export type ProgramSearchParams = {
    keyword: string;
    scopes?: SearchScope[];
    stages?: BusinessStage[];
    analysis?: MyAnalysisOption | null;
};

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

const toProgram = (p: SupportProgramResponse): SupportProgram => ({
    source: p.source,
    sourceId: p.source_id,
    title: p.title,
    organization: p.organization,
    category: p.category,
    categoryGroup: p.category_group ?? null,
    summary: p.summary,
    startDate: p.start_date,
    endDate: p.end_date,
    tags: p.tags,
    detailUrl: p.detail_url,
    matched: p.matched,
    matchReasons: p.match_reasons ?? [],
});

export async function searchPrograms({ keyword, scopes = [], stages = [], analysis }: ProgramSearchParams): Promise<SupportProgram[]> {
    const query = new URLSearchParams({ keyword });
    scopes.forEach((scope) => query.append("scope", scope));
    if (stages.length === 1) query.set("stage", stages[0]);
    if (analysis) query.set("input_id", String(analysis.inputId));
    const res = await fetch(`${BASE_URL}/support?${query.toString()}`, { credentials: "include" });
    if (res.status === 401) throw new Error("내 분석결과로 보려면 로그인이 필요해요.");
    if (!res.ok) throw new Error("지원사업 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
    const list: SupportProgramResponse[] = (await res.json()).data;
    return list.map(toProgram);
}

export async function getMyAnalyses(): Promise<MyAnalysisOption[]> {
    const res = await fetch(`${BASE_URL}/analyses/saved`, { credentials: "include" });
    if (!res.ok) return [];
    const list: MyAnalysisResponse[] = (await res.json()).data;
    return list.map((a) => ({ inputId: a.input_id, label: a.label, summary: a.summary }));
}

type BookmarkStatusResponse = {
    source: string;
    source_id: string;
    is_bookmarked: boolean;
};

export class LoginRequiredError extends Error {
    constructor() {
        super("로그인이 필요해요.");
    }
}

export const SUPPORT_BOOKMARKS_QUERY_KEY = ["support-bookmarks"] as const;

export const bookmarkKey = (source: string, sourceId: string) => `${source}:${sourceId}`;

export async function toggleSupportBookmark(source: string, sourceId: string): Promise<boolean> {
    const res = await fetch(`${BASE_URL}/bookmarks/support`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, source_id: sourceId }),
    });
    if (res.status === 401) throw new LoginRequiredError();
    if (!res.ok) throw new Error("관심 지원사업을 저장하지 못했습니다.");
    const data: BookmarkStatusResponse = (await res.json()).data;
    return data.is_bookmarked;
}

export type DeadlineAlertItem = {
    key: string;
    title: string;
    dday: number;
    detailUrl: string | null;
};

const ALERT_DDAYS = [0, 2];

type MyBookmarkResponse = {
    source: string;
    source_id: string;
    title: string;
    dday: number | null;
    detail_url: string | null;
    is_available: boolean;
};

export async function getDeadlineAlerts(): Promise<DeadlineAlertItem[]> {
    const res = await fetch(`${BASE_URL}/bookmarks/support/me`, { credentials: "include" });
    if (!res.ok) return [];
    const list: MyBookmarkResponse[] = (await res.json()).data ?? [];
    return list
        .filter((b) => b.is_available && b.dday !== null && ALERT_DDAYS.includes(b.dday))
        .sort((a, b) => (a.dday ?? 0) - (b.dday ?? 0))
        .map((b) => ({
            key: bookmarkKey(b.source, b.source_id),
            title: b.title,
            dday: b.dday as number,
            detailUrl: b.detail_url,
        }));
}

export async function getMyBookmarkKeys(): Promise<string[]> {
    const res = await fetch(`${BASE_URL}/bookmarks/support/keys`, { credentials: "include" });
    if (!res.ok) return [];
    return (await res.json()).data;
}
