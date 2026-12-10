"use client";

import { useEffect, useRef, useState } from "react";
import {
    bookmarkKey, getMyAnalyses, getMyBookmarkKeys, LoginRequiredError, MyAnalysisOption,
    BusinessStage, searchPrograms, SearchScope, SUPPORT_BOOKMARKS_QUERY_KEY, SupportProgram, toggleSupportBookmark,
} from "@/api/support/support.api";
import { useQueryClient } from "@tanstack/react-query";
import { useLenis } from "lenis/react";
import AnalysisFilter from "./AnalysisFilter";
import DeadlineAlert from "./DeadlineAlert";
import ProgramCard from "./ProgramCard";
import SearchBar from "./SearchBar";
import ScrollTopButton from "@/app/(public)/about/_components/shared/ScrollTopButton";

const PAGE_SIZE = 12;

const SORTS = [
    { value: "deadline", label: "마감임박순" },
    { value: "new", label: "신규순" },
] as const;
type SortOrder = (typeof SORTS)[number]["value"];

export default function SupportContainer() {
    const [keyword, setKeyword] = useState("");
    const [analyses, setAnalyses] = useState<MyAnalysisOption[]>([]);
    const [selected, setSelected] = useState<MyAnalysisOption | null>(null);
    const [programs, setPrograms] = useState<SupportProgram[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [searchKey, setSearchKey] = useState(0);
    const [reloadKey, setReloadKey] = useState(0);
    const [sort, setSort] = useState<SortOrder>("deadline");
    const [scopes, setScopes] = useState<SearchScope[]>([]);
    const [stages, setStages] = useState<BusinessStage[]>([]);
    const [highlightKey, setHighlightKey] = useState<string | null>(null);
    const pending = useRef<{ inputId: number | null; focus: string | null } | null>(null);
    const lenis = useLenis();
    const lenisRef = useRef(lenis);
    lenisRef.current = lenis;
    const analysesRef = useRef(analyses);
    analysesRef.current = analyses;
    const visited = useRef(false);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const queryClient = useQueryClient();

    const resetFilters = () => {
        setKeyword("");
        setSelected(null);
        setSort("deadline");
        setScopes([]);
        setStages([]);
        setSearchKey((k) => k + 1);
    };

    useEffect(() => {
        if (visited.current) {
            resetFilters();
            setReloadKey((k) => k + 1);
        }
        visited.current = true;
        const params = new URLSearchParams(window.location.search);
        if (params.has("input_id") || params.has("focus")) {
            const id = params.get("input_id");
            pending.current = { inputId: id ? Number(id) : null, focus: params.get("focus") };
            window.history.replaceState(window.history.state, "", window.location.pathname);
        }
        getMyAnalyses()
            .then((list) => {
                setAnalyses(list);
                const id = pending.current?.inputId;
                if (!id) return;
                const match = list.find((o) => o.inputId === id);
                if (match) setSelected(match);
                else pending.current = null;
            });
        getMyBookmarkKeys().then((keys) => setBookmarks(new Set(keys)));
    }, []);

    const focusProgram = (list: SupportProgram[], title: string) => {
        const index = list.findIndex((p) => p.title === title || p.title.startsWith(title));
        if (index < 0) return;
        const key = bookmarkKey(list[index].source, list[index].sourceId);
        setVisibleCount(Math.max(PAGE_SIZE, index + 1));
        setHighlightKey(key);
        let tries = 0;
        const scrollToCard = () => {
            const el = document.getElementById(`program-${key}`);
            if (!el) {
                if (tries++ < 20) window.setTimeout(scrollToCard, 100);
                return;
            }
            const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 90;
            const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerHeight - 40);
            const lenisNow = lenisRef.current;
            if (lenisNow) {
                lenisNow.resize();
                lenisNow.scrollTo(top, { duration: 0.8, force: true });
            } else {
                window.scrollTo({ top, behavior: "smooth" });
            }
        };
        window.setTimeout(scrollToCard, 300);
        window.setTimeout(() => setHighlightKey(null), 3500);
    };

    const focusFromNotice = (inputId: number | null, focus: string | null) => {
        const match = inputId ? analysesRef.current.find((o) => o.inputId === inputId) ?? null : null;
        if (inputId && !match) return;
        const unchanged =
            keyword === "" && scopes.length === 0 && stages.length === 0 && sort === "deadline" &&
            (selected?.inputId ?? null) === (match?.inputId ?? null) && !loading;
        if (unchanged) {
            if (focus) focusProgram(programs, focus);
            return;
        }
        pending.current = { inputId: match?.inputId ?? null, focus };
        setKeyword("");
        setScopes([]);
        setStages([]);
        setSort("deadline");
        setSearchKey((k) => k + 1);
        setSelected(match);
        setReloadKey((k) => k + 1);
    };
    const noticeRef = useRef(focusFromNotice);
    noticeRef.current = focusFromNotice;

    useEffect(() => {
        const onNotice = (e: Event) => {
            const { inputId, focus } = (e as CustomEvent<{ inputId: number | null; focus: string | null }>).detail;
            noticeRef.current(inputId, focus);
        };
        window.addEventListener("support-notice", onNotice);
        return () => window.removeEventListener("support-notice", onNotice);
    }, []);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        searchPrograms({ keyword, scopes, stages, analysis: selected })
            .then((list) => {
                if (cancelled) return;
                setPrograms(list);
                setVisibleCount(PAGE_SIZE);
                const target = pending.current;
                if (target && (target.inputId === null || target.inputId === selected?.inputId)) {
                    pending.current = null;
                    if (target.focus) focusProgram(list, target.focus);
                }
            })
            .catch((e: Error) => !cancelled && setError(e.message))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [keyword, scopes, stages, selected, reloadKey]);

    const hasMore = visibleCount < programs.length;

    useEffect(() => {
        const el = sentinelRef.current;
        if (!el || loading || !hasMore) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) setVisibleCount((n) => n + PAGE_SIZE);
            },
            { rootMargin: "400px 0px" },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [loading, hasMore, visibleCount, programs.length]);

    const flipBookmark = (key: string) => {
        setBookmarks((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const toggleBookmark = async (program: SupportProgram) => {
        const key = bookmarkKey(program.source, program.sourceId);
        flipBookmark(key);
        try {
            await toggleSupportBookmark(program.source, program.sourceId);
            queryClient.invalidateQueries({ queryKey: SUPPORT_BOOKMARKS_QUERY_KEY });
        } catch (e) {
            flipBookmark(key);
            alert(e instanceof LoginRequiredError ? "로그인하면 관심 지원사업으로 저장할 수 있습니다." : "관심 지원사업을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        }
    };


    const changeSort = (next: SortOrder) => {
        setSort(next);
        setVisibleCount(PAGE_SIZE);
    };

    const sorted = sort === "new"
        ? [...programs].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""))
        : programs;

    const columns: SupportProgram[][] = [[], [], []];
    sorted.slice(0, visibleCount).forEach((p, i) => columns[i % 3].push(p));

    return (
        <div className="relative min-h-screen overflow-hidden bg-white px-[5%]">
            <div className="pointer-events-none absolute left-1/2 top-20 h-150 w-225 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(94,240,220,0.14),transparent)]" />
            <main className="relative mx-auto w-full max-w-[1280px] pb-50 pt-50">
                <h1 className="text-center text-5xl font-bold leading-[1.3] text-main">내 사업에 맞는 지원사업을 찾아보세요</h1>

                <DeadlineAlert refreshKey={bookmarks.size} />

                <div className="mt-15 flex justify-center">
                    <SearchBar
                        key={searchKey}
                        scopes={scopes}
                        stages={stages}
                        onScopesChange={setScopes}
                        onStagesChange={setStages}
                        onSearch={setKeyword}
                    />
                </div>

                <div className="mt-12 flex justify-center">
                    <AnalysisFilter options={analyses} selected={selected} onChange={setSelected} />
                </div>

                <section aria-live="polite" className="mt-30">
                    {loading ? (
                        <p className="py-20 text-center text-[19px] text-ink-400">지원사업을 불러오는 중입니다…</p>
                    ) : error ? (
                        <p className="py-20 text-center text-[19px] text-danger">{error}</p>
                    ) : programs.length === 0 ? (
                        <div className="py-20 text-center">
                            {selected ? (
                                <>
                                    <p className="text-[22px] font-bold text-ink-900">
                                        {keyword ? (
                                            <>
                                                검색어와 <span className="text-sub-700">{selected.label}</span> 조건에 맞는 지원사업이 없습니다
                                            </>
                                        ) : (
                                            <>
                                                <span className="text-sub-700">{selected.label}</span> 업종과 관련된 지원사업이 없습니다
                                            </>
                                        )}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="mt-6 rounded-full border border-line bg-white px-6 py-3 text-[17px] font-semibold text-ink-700 hover:bg-surface"
                                    >
                                        전체 지원사업 보기
                                    </button>
                                </>
                            ) : (
                                <>
                                    <p className="text-[22px] font-bold text-ink-900">조건에 맞는 지원사업이 없습니다</p>
                                    <p className="mt-3 text-[19px] text-ink-400">검색어를 바꿔서 다시 검색해 주세요.</p>
                                </>
                            )}
                        </div>
                    ) : (
                        <>
                            {selected && (
                                <p className="mb-14 text-center text-[19px] text-ink-500">
                                    <b className="font-bold text-sub-700">{selected.label}</b> 기준으로 관련 지원사업{" "}
                                    <b className="font-bold text-sub-700">{programs.length}건</b>이 조회되었습니다
                                </p>
                            )}
                            <div className="mb-10 flex justify-end gap-2">
                                {SORTS.map(({ value, label }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        aria-pressed={sort === value}
                                        onClick={() => changeSort(value)}
                                        className={`rounded-full px-5 py-2.5 text-[17px] font-semibold transition ${
                                            sort === value ? "bg-main-dark text-white" : "border border-line bg-white text-ink-400 hover:bg-surface"
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-3 gap-x-20">
                                {columns.map((col, c) => (
                                    <div key={c} className={`flex flex-col gap-20 ${c === 1 ? "pt-40" : ""}`}>
                                        {col.map((p) => {
                                            const key = bookmarkKey(p.source, p.sourceId);
                                            return (
                                                <div
                                                    key={key}
                                                    id={`program-${key}`}
                                                    className={`rounded-[40px] transition-shadow duration-500 ${
                                                        highlightKey === key ? "ring-4 ring-sub ring-offset-4" : ""
                                                    }`}
                                                >
                                                    <ProgramCard
                                                        program={p}
                                                        bookmarked={bookmarks.has(key)}
                                                        onToggleBookmark={() => toggleBookmark(p)}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                            {hasMore && (
                                <div ref={sentinelRef} className="py-16 text-center text-[17px] text-ink-400">
                                    지원사업을 더 불러오는 중입니다…
                                </div>
                            )}
                        </>
                    )}
                </section>
                <ScrollTopButton />
            </main>
        </div>
    );
}
