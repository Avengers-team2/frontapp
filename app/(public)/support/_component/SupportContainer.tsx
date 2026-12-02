"use client";

import { useEffect, useRef, useState } from "react";
import {
    bookmarkKey, getMyAnalyses, getMyBookmarkKeys, LoginRequiredError, MyAnalysisOption,
    searchPrograms, SearchScope, SUPPORT_BOOKMARKS_QUERY_KEY, SupportProgram, toggleSupportBookmark,
} from "@/api/support/support.api";
import { useQueryClient } from "@tanstack/react-query";
import AnalysisFilter from "./AnalysisFilter";
import ProgramCard from "./ProgramCard";
import SearchBar from "./SearchBar";
import ScrollTopButton from "@/app/(public)/about/_components/shared/ScrollTopButton";

const PAGE_SIZE = 12;

export default function SupportContainer() {
    const [keyword, setKeyword] = useState("");
    const [scope, setScope] = useState<SearchScope>("all");
    const [analyses, setAnalyses] = useState<MyAnalysisOption[]>([]);
    const [selected, setSelected] = useState<MyAnalysisOption | null>(null);
    const [programs, setPrograms] = useState<SupportProgram[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const sentinelRef = useRef<HTMLDivElement>(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        // 분석 결과 화면에서 넘어온 경우(?input_id=) 그 분석 조건을 미리 선택해 둔다
        getMyAnalyses()
            .then((list) => {
                setAnalyses(list);
                const id = new URLSearchParams(window.location.search).get("input_id");
                const match = id ? list.find((o) => o.inputId === Number(id)) : undefined;
                if (match) setSelected(match);
            })
            .catch(() => setAnalyses([]));
        getMyBookmarkKeys().then((keys) => setBookmarks(new Set(keys)));
    }, []);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        searchPrograms({ keyword, scope, analysis: selected })
            .then((list) => {
                if (cancelled) return;
                setPrograms(list);
                setVisibleCount(PAGE_SIZE);
            })
            .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "목록을 불러오지 못했어요."))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [keyword, scope, selected]);

    const hasMore = visibleCount < programs.length;

    useEffect(() => {
        const el = sentinelRef.current;
        if (!el || loading || !hasMore) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) setVisibleCount((n) => Math.min(n + PAGE_SIZE, programs.length));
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
            alert(e instanceof LoginRequiredError ? "로그인하면 관심 지원사업으로 저장할 수 있어요." : "관심 지원사업을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
        }
    };

    const matchedCount = programs.filter((p) => p.matched).length;

    const columns: SupportProgram[][] = [[], [], []];
    programs.slice(0, visibleCount).forEach((p, i) => columns[i % 3].push(p));

    return (
        <div className="relative min-h-screen overflow-hidden bg-white px-[5%]">
            <div className="pointer-events-none absolute left-1/2 top-20 h-150 w-225 -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(94,240,220,0.14),transparent)]" />
            <main className="relative mx-auto w-full max-w-[1280px] pb-50 pt-50">
                <h1 className="text-center text-5xl font-bold leading-[1.3] text-main">내 사업에 맞는 지원사업을 찾아보세요</h1>

                <div className="mt-15 flex justify-center">
                    <SearchBar
                        onSearch={(k, s) => {
                            setKeyword(k);
                            setScope(s);
                        }}
                    />
                </div>

                <div className="mt-12 flex justify-center">
                    <AnalysisFilter options={analyses} selected={selected} onChange={setSelected} />
                </div>

                <section aria-live="polite" className="mt-30">
                    {loading ? (
                        <p className="py-20 text-center text-[19px] text-ink-400">지원사업을 불러오는 중이에요…</p>
                    ) : error ? (
                        <p className="py-20 text-center text-[19px] text-danger">{error}</p>
                    ) : programs.length === 0 ? (
                        <div className="py-20 text-center">
                            <p className="text-[22px] font-bold text-ink-900">조건에 맞는 지원사업이 없어요</p>
                            <p className="mt-3 text-[19px] text-ink-400">검색어를 바꾸거나 분석 필터를 해제해 보세요.</p>
                        </div>
                    ) : (
                        <>
                            {selected && (
                                <p className="mb-14 text-center text-[19px] text-ink-500">
                                    {matchedCount > 0 ? (
                                        <>
                                            <b className="font-bold text-sub-700">{selected.label}</b> 기준으로 관련 지원사업{" "}
                                            <b className="font-bold text-sub-700">{matchedCount}건</b>을 먼저 보여 드려요
                                        </>
                                    ) : (
                                        <>
                                            <b className="font-bold text-sub-700">{selected.label}</b> 업종에 딱 맞는 지원사업은 아직 없어서, 창업 단계에 맞는 서울 지원사업을 먼저 보여 드려요
                                        </>
                                    )}
                                </p>
                            )}
                            <div className="grid grid-cols-3 gap-x-20">
                                {columns.map((col, c) => (
                                    <div key={c} className={`flex flex-col gap-20 ${c === 1 ? "pt-40" : ""}`}>
                                        {col.map((p) => {
                                            const key = bookmarkKey(p.source, p.sourceId);
                                            return (
                                                <ProgramCard
                                                    key={key}
                                                    program={p}
                                                    bookmarked={bookmarks.has(key)}
                                                    onToggleBookmark={() => toggleBookmark(p)}
                                                />
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                            {hasMore && (
                                <div ref={sentinelRef} className="py-16 text-center text-[17px] text-ink-400">
                                    지원사업을 더 불러오는 중이에요…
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
