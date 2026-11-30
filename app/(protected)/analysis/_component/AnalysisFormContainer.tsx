"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { FieldMessage, goToField, shakeClass } from "@/components/form/FormMotion";
import { toLoginHref } from "@/lib/loginRedirect";
import { useForm, useWatch } from "react-hook-form";
import { ApiError, createAnalysisInput, getAreaIndustries, type IndustryStatus } from "@/api/analysis/analysis.api";
import {
    AnalysisFormValues, BUSINESS_STATUSES, DEFAULT_VALUES, FORM_DRAFT_KEY, FORM_RESTORE_KEY, MAX_ANALYSES, NOTE_MAX,
    OPERATING_SLOT_HOURS, OPERATING_TIMES, SECTIONS, STORE_SIZES, TARGET_AGES, TARGET_GENDERS,
} from "./analysis.data";
import AnalysisSummaryRow from "./AnalysisSummaryRow";
import BudgetForm from "./BudgetForm";
import ChipGroup from "./ChipGroup";
import FormSection from "./FormSection";
import FranchiseField from "./FranchiseField";
import IndustrySelect from "./IndustrySelect";
import LiquidSubmitButton from "./LiquidSubmitButton";
import OperatingTimeField from "./OperatingTimeField";
import ProgressCard from "./ProgressCard";
import SectionNav from "./SectionNav";
import StoreSizeSelect from "./StoreSizeSelect";
import AreaSearch from "./AreaSearch";

const REQUIRED_TOTAL = SECTIONS.filter((s) => s.required).length;
// 채워야 하는 칸들 (화면 순서대로). missing 이면 버튼을 눌렀을 때 흔들리고 그 칸으로 이동한다
function getFields(v: AnalysisFormValues) {
    return [
        { name: "status", section: "status", message: "분석 목적을 선택해 주세요.", missing: v.businessStatus === "" },
        { name: "area", section: "area", message: "상권을 검색해서 선택해 주세요.", missing: v.areaCode === "" },
        { name: "industry", section: "industry", message: "업종을 소분류까지 선택해 주세요.", missing: v.industrySmall === "" },
        { name: "franchise", section: "franchise", message: "프랜차이즈 여부를 선택해 주세요.", missing: v.isFranchise === "" },
        // 프랜차이즈가 "예"면 브랜드까지 골라야 한다
        { name: "brand", section: "franchise", message: "브랜드를 검색해서 선택해 주세요.", missing: v.isFranchise === "예" && v.franchiseBrand === "" },
        { name: "deposit", section: "budget", message: "창업 예산을 확인하고 조정해 주세요.", missing: !v.budgetTouched || !(v.depositMax > 0) },
        { name: "size", section: "size", message: "매장 규모를 선택해 주세요.", missing: v.storeSize === "" },
        { name: "time", section: "time", message: "영업 시작·종료 시간을 골라 주세요.", missing: !v.timeUndecided && (v.openTime === "" || v.closeTime === "" || v.openTime === v.closeTime) },
        { name: "days", section: "time", message: "영업 요일을 선택해 주세요.", missing: v.operatingDays.length === 0 },
        { name: "ages", section: "target", message: "연령대를 선택해 주세요.", missing: v.targetAges.length === 0 },
        { name: "gender", section: "target", message: "성별을 선택해 주세요.", missing: v.targetGenders.length === 0 },
        { name: "note", section: "note", message: `${NOTE_MAX}자 이하로 줄여 주세요.`, missing: v.extraNote.length > NOTE_MAX },
    ] as const;
}
type FieldName = ReturnType<typeof getFields>[number]["name"];
const fieldId = (name: string) => `analysis-field-${name}`;
const LOADING_MS = 1200; // 제출 버튼의 로딩을 보여주는 최소 시간

const missingOf = (v: AnalysisFormValues) => getFields(v).filter((f) => f.missing);
const doneOf = (v: AnalysisFormValues) => {
    const missing = missingOf(v);
    return SECTIONS.filter((s) => s.required && !missing.some((f) => f.section === s.id)).length;
};
const freshValues = (): AnalysisFormValues => structuredClone(DEFAULT_VALUES);

const hourOf = (time: string) => Number(time.slice(0, 2));

function scrollToY(target: number) {
    const from = window.scrollY;
    const to = Math.max(0, target);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || Math.abs(to - from) < 2) {
        window.scrollTo({ top: to, behavior: "instant" });
        return;
    }
    const duration = 600;
    const start = performance.now();
    const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        window.scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
        if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

function toSlots(v: AnalysisFormValues) {
    if (v.timeUndecided) return ["미정"];
    const start = hourOf(v.openTime);
    const close = hourOf(v.closeTime);
    const end = close <= start ? close + 24 : close;
    const covered = new Set<number>();
    for (let h = start; h < end; h++) covered.add(h % 24);
    return OPERATING_TIMES.filter((slot) => {
        const range = OPERATING_SLOT_HOURS[slot];
        if (!range) return false;
        for (let h = range[0]; h < range[1]; h++) if (covered.has(h % 24)) return true;
        return false;
    });
}

function summaryLines(v: AnalysisFormValues) {
    const money = (n: number) => (n >= 10000 ? `${(n / 10000).toLocaleString()}억` : `${n.toLocaleString()}만`);
    const size = STORE_SIZES.find((s) => s.value === v.storeSize);
    const time = v.timeUndecided ? "미정" : v.openTime && v.closeTime ? `${v.openTime} ~ ${v.closeTime}` : "";
    const days = v.operatingDays.join(" · ");
    const franchise = v.isFranchise === "예" ? (v.franchiseBrand ? `예 · ${v.franchiseBrand}` : "예") : v.isFranchise;
    const values: Record<string, string> = {
        status: v.businessStatus,
        area: v.areaName,
        industry: v.industrySmall ? `${v.industryLarge} › ${v.industryMid} › ${v.industrySmall}` : "",
        franchise,
        budget: v.budgetTouched && v.depositMax > 0 ? `${money(v.depositMin)}원 ~ ${money(v.depositMax)}원` : "",
        size: size ? `${size.label} (${size.desc})` : "",
        time: [time, days].filter(Boolean).join(" / "),
        target: [v.targetAges.join(" · "), v.targetGenders.join(" · ")].filter(Boolean).join(" / "),
        note: v.extraNote.trim(),
    };
    return SECTIONS.filter((s) => s.required || values[s.id]).map((s) => ({ label: s.label, value: values[s.id] ?? "" }));
}

function toPayload(v: AnalysisFormValues) {
    return {
        trdar_cd: v.areaCode,
        industry_large: v.industryLarge,
        industry_mid: v.industryMid,
        industry_small: v.industrySmall,
        deposit_min: v.depositMin,
        deposit_max: v.depositMax,
        monthly_rent_max: null,
        interior_budget_max: null,
        store_size: v.storeSize || null,
        operating_times: toSlots(v),
        operating_days: v.operatingDays,
        target_ages: v.targetAges,
        target_gender: toGender(v.targetGenders),
        business_status: v.businessStatus,
        is_franchise: v.isFranchise || null,
        franchise_brand: v.franchiseBrand || null,
        extra_note: v.extraNote.trim() || null,
    };
}

function toGender(genders: string[]) {
    if (genders.length === 0) return null;
    return genders.length === 1 ? genders[0] : "상관없음";
}

function restoreDraft(saved: Partial<AnalysisFormValues> & { targetGender?: string; operatingTimes?: string[] }): AnalysisFormValues {
    const { targetGender, ...rest } = saved;
    delete rest.operatingTimes;
    const merged = { ...freshValues(), ...rest };
    const genders = merged.targetGenders.length > 0 ? merged.targetGenders
        : targetGender === "상관없음" ? [...TARGET_GENDERS]
        : targetGender && TARGET_GENDERS.includes(targetGender) ? [targetGender] : [];
    return {
        ...merged,
        targetGenders: genders,
        businessStatus: BUSINESS_STATUSES.includes(merged.businessStatus) ? merged.businessStatus : "",
    };
}

export default function AnalysisFormContainer() {
    const { control, register, handleSubmit, setValue, reset } = useForm<AnalysisFormValues>({ defaultValues: DEFAULT_VALUES });

    const values = useWatch({ control }) as AnalysisFormValues;

    // 결과 화면에서 "조건 수정"으로 들어왔으면 직전에 제출한 입력값을 채워 둔다.
    // useWatch 가 구독을 시작한 뒤에 reset 해야 values 가 따라 바뀐다 (그래서 이 위치).
    useEffect(() => {
        try {
            if (!sessionStorage.getItem(FORM_RESTORE_KEY)) return;
            sessionStorage.removeItem(FORM_RESTORE_KEY);
            const saved = sessionStorage.getItem(FORM_DRAFT_KEY);
            if (saved) reset(restoreDraft(JSON.parse(saved) as Partial<AnalysisFormValues>));
        } catch {
            // 저장된 값이 없거나 깨졌으면 빈 입력창으로 둔다
        }
    }, [reset]);

    const set = (patch: Partial<AnalysisFormValues>) => {
        (Object.keys(patch) as (keyof AnalysisFormValues)[]).forEach((key) =>
            setValue(key, patch[key] as never, { shouldDirty: true }),
        );
    };
    // 메인·서비스 소개의 "체크 시작"으로 온 주소(?address=)는 희망 지역 검색창에 넣고 목록을 연다.
    // 상권은 자동으로 고르지 않는다(맞는 상권이 없을 수 있어서). 다른 입력값은 그대로 둔다.
    const [areaRequest, setAreaRequest] = useState<{ text: string } | null>(null);
    useEffect(() => {
        const address = new URLSearchParams(window.location.search).get("address")?.trim();
        if (!address) return;
        // 화면 이동 뒤의 스크롤이 끝난 다음에 처리한다
        const timer = window.setTimeout(() => {
            window.history.replaceState(null, "", window.location.pathname); // 새로고침해도 다시 덮어쓰지 않게
            setValue("areaCode", "");
            setValue("areaName", "");
            setAreaRequest({ text: address });
            goToField(fieldId("area"));
        }, 300);
        return () => window.clearTimeout(timer);
    }, [setValue]);

    // 선택한 상권 기준으로 업종마다 분석 가능 여부를 받아 온다. 실패해도 선택·분석에는 영향이 없다 (표시만 빠진다)
    const { data: areaIndustries } = useQuery({
        queryKey: ["areaIndustries", values.areaCode],
        queryFn: () => getAreaIndustries(values.areaCode),
        enabled: values.areaCode !== "",
        staleTime: 5 * 60 * 1000,
        retry: false,
    });
    const statusMap = useMemo(() => {
        const map = new Map<string, IndustryStatus>();
        for (const item of areaIndustries ?? []) {
            for (const f of item.frontIndustries) map.set(`${f.large}|${f.mid}|${f.small ?? ""}`, item.status);
        }
        return map;
    }, [areaIndustries]);
    // 서버 매핑과 같은 순서로 찾는다: (대, 중, 소) 먼저, 없으면 (대, 중, 중분류 전체)
    const statusOf = (large: string, mid: string, small: string) =>
        values.areaCode === "" ? undefined : (statusMap.get(`${large}|${mid}|${small}`) ?? statusMap.get(`${large}|${mid}|`));

    const fields = getFields(values);
    const missing = fields.filter((f) => f.missing);
    // 입력 현황: 필수 구역 중 빠진 칸이 없는 구역 수
    const done = SECTIONS.filter((s) => s.required && !missing.some((f) => f.section === s.id)).length;

    // 빈 칸이 있는 채로 버튼을 누른 횟수(흔들림)와, 그때 비어 있던 칸들(빨간 표시 대상)
    const [shakeKey, setShakeKey] = useState(0);
    const [markedNames, setMarkedNames] = useState<FieldName[]>([]);
    // 표시한 칸만 빨갛게 하고, 채우는 즉시 풀린다
    const errorOf = (name: FieldName) => markedNames.includes(name) && missing.some((f) => f.name === name);
    const messageOf = (name: FieldName) => (errorOf(name) ? fields.find((f) => f.name === name)?.message : null);
    const shake = (name: FieldName) => shakeClass(shakeKey, errorOf(name));
    const [analyses, setAnalyses] = useState<AnalysisFormValues[]>(() => [freshValues()]);
    const [openIndex, setOpenIndex] = useState(0);
    const [collapsed, setCollapsed] = useState(false);
    const [focusRequest, setFocusRequest] = useState<{ id: string; n: number; delay: number } | null>(null);
    const [motion, setMotion] = useState<"open" | "closing" | "hidden" | "opening">("open");
    const switching = useRef(false);

    const runSwitch = (apply: () => void) => {
        if (switching.current) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            apply();
            return;
        }
        switching.current = true;
        const expand = () => {
            apply();
            setMotion("hidden");
            requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                    setMotion("opening");
                    window.setTimeout(() => {
                        setMotion("open");
                        switching.current = false;
                        requestAnimationFrame(syncDock);
                    }, 600);
                }),
            );
        };
        if (collapsed) {
            expand();
            return;
        }
        setMotion("closing");
        window.setTimeout(expand, 350);
    };

    const collapseAll = () => {
        if (switching.current || collapsed) return;
        const snapshot = analyses.map((a, i) => (i === openIndex ? values : a));
        const finish = () => {
            setAnalyses(snapshot);
            setCollapsed(true);
            setMotion("hidden");
            setMarkedNames([]);
            window.setTimeout(() => {
                switching.current = false;
                syncDock();
            }, 600);
        };
        switching.current = true;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            finish();
            return;
        }
        setMotion("closing");
        window.setTimeout(finish, 350);
    };
    const list = collapsed ? analyses : analyses.map((a, i) => (i === openIndex ? values : a));

    useEffect(() => {
        if (!focusRequest) return;
        const timer = window.setTimeout(() => {
            if (!focusRequest.id.startsWith("analysis-")) {
                goToField(focusRequest.id);
                return;
            }
            const el = document.getElementById(focusRequest.id);
            if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 128);
        }, focusRequest.delay);
        return () => window.clearTimeout(timer);
    }, [focusRequest]);
    const requestFocus = (id: string, delay = 200) => setFocusRequest((prev) => ({ id, n: (prev?.n ?? 0) + 1, delay }));

    const openAnalysis = (index: number, marks: FieldName[] = []) => {
        if (!collapsed && index === openIndex && marks.length === 0) return;
        const snapshot = list;
        runSwitch(() => {
            setCollapsed(false);
            setAnalyses(snapshot);
            reset(snapshot[index]);
            setOpenIndex(index);
            setMarkedNames(marks);
            if (marks.length > 0) setShakeKey((k) => k + 1);
            requestFocus(marks.length > 0 ? fieldId(marks[0]) : "analysis-open", marks.length > 0 ? 650 : 100);
        });
    };

    const markCurrent = () => {
        setMarkedNames(missing.map((f) => f.name));
        setShakeKey((k) => k + 1);
        requestFocus(fieldId(missing[0].name));
    };

    const addAnalysis = () => {
        if (!collapsed && missing.length > 0) {
            markCurrent();
            return;
        }
        if (list.length >= MAX_ANALYSES) return;
        const next = [...list, freshValues()];
        runSwitch(() => {
            setCollapsed(false);
            setAnalyses(next);
            reset(next[next.length - 1]);
            setOpenIndex(next.length - 1);
            setMarkedNames([]);
            requestFocus("analysis-list", 100);
        });
    };

    const removeAnalysis = (index: number) => {
        if (!window.confirm(`분석 ${index + 1}을(를) 삭제할까요? 입력한 내용이 사라집니다.`)) return;
        const next = list.filter((_, i) => i !== index);
        const nextOpen = index < openIndex ? openIndex - 1 : index === openIndex ? Math.min(index, next.length - 1) : openIndex;
        if (collapsed || index !== openIndex) {
            setAnalyses(next);
            setOpenIndex(nextOpen);
            return;
        }
        runSwitch(() => {
            setAnalyses(next);
            setOpenIndex(nextOpen);
            reset(next[nextOpen]);
            setMarkedNames([]);
        });
    };

    // 벗어났다 돌아오면 오류 표시는 지운다 (입력한 값은 그대로 남는다)
    useEffect(() => {
        return () => {
            setShakeKey(0);
            setMarkedNames([]);
        };
    }, []);

    // 버튼이 원래 자리(폼 끝)에 도착하면 가로로 꽉 채운다.
    // 아래 56px 은 버튼의 bottom-14 와 같고, 위는 크게 잡아 화면 위로 지나간 경우도 도착으로 본다
    const dockRef = useRef<HTMLDivElement>(null);
    const [docked, setDocked] = useState(false);
    const syncDock = () => {
        const el = dockRef.current;
        if (el) setDocked(el.getBoundingClientRect().top < window.innerHeight - 56);
    };
    useEffect(() => {
        const el = dockRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!switching.current) setDocked(entry.isIntersecting);
        }, {
            rootMargin: "100000px 0px -56px 0px",
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const router = useRouter();
    const [submitting, setSubmitting] = useState(false);
    const [sent, setSent] = useState(false);
    const [isNavigating, startNavigation] = useTransition();
    const busy = submitting || isNavigating;

    const onSubmit = async (current: AnalysisFormValues) => {
        const all = list.map((v, i) => (i === openIndex ? current : v));
        // 빈 칸이 있으면 흔들고 첫 번째 빈 칸으로 부드럽게 이동한다
        const firstBad = all.findIndex((v) => missingOf(v).length > 0);
        if (!collapsed && firstBad === openIndex) {
            markCurrent();
            return;
        }
        if (firstBad >= 0) {
            openAnalysis(firstBad, missingOf(all[firstBad]).map((f) => f.name));
            return;
        }
        const data = all[0];
        setSubmitting(true);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // 서버가 빨리 답해도 로딩 모양(줄어드는 동그라미)이 끝까지 보이게, 요청과 함께 최소 시간을 잰다
        const minLoading = new Promise((resolve) => setTimeout(resolve, reduced ? 0 : LOADING_MS));
        try {
            const ids: number[] = [];
            for (const v of all) {
                const { input_id } = await createAnalysisInput(toPayload(v));
                ids.push(input_id);
            }
            const input_id = ids[0];
            // "조건 수정"으로 돌아올 때 되살릴 수 있게 입력값을 남긴다
            try {
                sessionStorage.setItem(FORM_DRAFT_KEY, JSON.stringify(data));
            } catch {
                // 저장소를 못 써도 분석 진행에는 영향 없음
            }
            // 선택한 상권 코드·업종을 URL 에 남긴다 (새로고침해도 결과 페이지가 같은 상권을 그린다)
            const query = new URLSearchParams({
                area: data.areaCode,
                areaName: data.areaName,
                industry: data.industrySmall,
            });
            // 프랜차이즈 브랜드를 골랐으면 결과 화면이 같은 브랜드 점포를 강조할 수 있게 함께 남긴다
            if (data.isFranchise === "예" && data.franchiseBrand) query.set("brand", data.franchiseBrand);
            // 요청은 끝났으니 submitting 은 풀고, 화면 이동이 끝날 때까지는 isNavigating 이 버튼을 막는다.
            // (이동 뒤 입력 화면으로 돌아와도 "요청 중" 상태가 남지 않게 하려고)
            await minLoading;
            setSubmitting(false);
            // 버튼의 완료 체크가 보이도록 잠깐 기다렸다가 이동한다
            setSent(true);
            await new Promise((resolve) => setTimeout(resolve, reduced ? 100 : 400));
            // 기다리는 사이에 다른 페이지로 나갔으면 결과 화면으로 끌고 가지 않는다
            if (window.location.pathname !== "/analysis") {
                setSent(false);
                return;
            }
            startNavigation(() => {
                router.push(`/analysis/result/${input_id}?${query}`);
                // 전환과 함께 반영되므로, 화면이 바뀌기 전까지는 완료 모양이 유지된다
                setSent(false);
            });
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                alert("로그인이 필요합니다. 로그인 후 다시 시도해 주세요.");
                router.push(toLoginHref());
            } else {
                alert(e instanceof Error ? e.message : "분석 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.");
            }
            setSubmitting(false);
        }
    };

    return (
        <>
            <section className="relative overflow-hidden bg-navy-950 px-[5%] pt-20">
                <div
                    aria-hidden
                    className="absolute inset-0 bg-[url('/assets/images/analysis/hero-bg.jpg')] bg-cover bg-center"
                />
                <div aria-hidden className="absolute inset-0 bg-linear-to-r from-navy-950 via-navy-950/70 to-transparent" />
                <div className="relative mx-auto flex h-[300px] w-full max-w-[1440px] items-center justify-between">
                    <div>
                        <p className="text-[17px] text-mist-300">홈 › 상권 분석</p>
                        <h1 className="mt-5 text-[52px] font-bold tracking-tight text-white">
                            어디에서, 어떤 가게를 <span className="text-mint">열고 싶으세요?</span>
                        </h1>
                        <p className="mt-6 text-[18px] text-mist-100">5분이면 상권 분석과 지원사업 매칭 결과를 받아볼 수 있습니다.</p>
                    </div>
                    <ProgressCard done={done} total={REQUIRED_TOTAL} />
                </div>
            </section>

            <div className="bg-white px-[5%] overflow-x-clip">
                <div className="mx-auto flex w-full max-w-[1440px] gap-16 pb-24">
                    <div className={`shrink-0 transition-opacity duration-300 ${collapsed ? "pointer-events-none opacity-30" : ""}`}>
                        <SectionNav key={openIndex} />
                    </div>

                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        // 다 채우기 전에는 입력칸에서 Enter 를 눌러도 제출되지 않게 한다
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && e.target instanceof HTMLInputElement && missing.length > 0) e.preventDefault();
                        }}
                        noValidate
                        className="min-w-0 flex-1 pt-10"
                    >
                        <div id="analysis-list" className="scroll-mt-32 space-y-4">
                            {list.slice(0, collapsed ? list.length : openIndex).map((v, i) => (
                                <AnalysisSummaryRow key={i} index={i} open={false} lines={summaryLines(v)} done={doneOf(v)} total={REQUIRED_TOTAL}
                                    canRemove={list.length > 1} onOpen={() => openAnalysis(i)} onRemove={() => removeAnalysis(i)} />
                            ))}
                            {!collapsed && (
                                <div id="analysis-open" className="scroll-mt-32">
                                    <AnalysisSummaryRow index={openIndex} open lines={[]} done={done} total={REQUIRED_TOTAL}
                                        canRemove={list.length > 1} onOpen={collapseAll} onRemove={() => removeAnalysis(openIndex)} />
                                </div>
                            )}
                        </div>

                        <div
                            className={`grid transition-[grid-template-rows,opacity] ease-in-out ${
                                motion === "closing" ? "duration-300" : "duration-500"
                            } ${motion === "open" || motion === "opening" ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                        >
                            <div key={openIndex} className={`min-h-0 ${motion === "open" ? "" : "overflow-hidden"}`}>
                                <FormSection id="status" title="분석 목적" required>
                                    <div id={fieldId("status")} className={shake("status")}>
                                        <ChipGroup options={BUSINESS_STATUSES} value={values.businessStatus}
                                            invalid={errorOf("status")} onChange={(v) => set({ businessStatus: v })} />
                                    </div>
                                    <FieldMessage message={messageOf("status")} />
                                </FormSection>

                                <FormSection id="area" title="희망 지역" required>
                                    <div id={fieldId("area")} className={shake("area")}>
                                        <AreaSearch
                                            areaName={values.areaName}
                                            selected={values.areaCode !== ""}
                                            invalid={errorOf("area")}
                                            openRequest={areaRequest}
                                            onSelect={(a) => set({ areaCode: a.code, areaName: a.name })}
                                            onClear={() => set({ areaCode: "", areaName: "" })}
                                        />
                                    </div>
                                    <FieldMessage message={messageOf("area")} />
                                </FormSection>

                                <FormSection id="industry" title="업종" required>
                                    <div id={fieldId("industry")} className={shake("industry")}>
                                        <IndustrySelect
                                            value={{ large: values.industryLarge, mid: values.industryMid, small: values.industrySmall }}
                                            invalid={errorOf("industry")}
                                            onChange={(v) => set({ industryLarge: v.large, industryMid: v.mid, industrySmall: v.small })}
                                            statusOf={statusOf}
                                        />
                                    </div>
                                    <FieldMessage message={messageOf("industry")} />
                                </FormSection>

                                <FormSection id="franchise" title="프랜차이즈 여부" required>
                                    <FranchiseField
                                        isFranchise={values.isFranchise}
                                        brand={values.franchiseBrand}
                                        brandCategory={values.franchiseCategory}
                                        onChangeIsFranchise={(v) => set({ isFranchise: v })}
                                        onChangeBrand={(b) => set({ franchiseBrand: b.name, franchiseCategory: b.category })}
                                        fieldId={fieldId}
                                        shake={shake}
                                        errorOf={errorOf}
                                        messageOf={messageOf}
                                    />
                                </FormSection>

                                <FormSection id="budget" title="창업 예산" required>
                                    <BudgetForm
                                        value={{ depositMin: values.depositMin, depositMax: values.depositMax }}
                                        onChange={(v) => set({ ...v, budgetTouched: true })}
                                        fieldId={fieldId}
                                        shake={shake}
                                        messageOf={messageOf}
                                    />
                                </FormSection>

                                <FormSection id="size" title="매장 규모" required>
                                    <div id={fieldId("size")} className={shake("size")}>
                                        <StoreSizeSelect value={values.storeSize} invalid={errorOf("size")}
                                            onChange={(v) => set({ storeSize: v })} />
                                    </div>
                                    <FieldMessage message={messageOf("size")} />
                                </FormSection>

                                <FormSection id="time" title="운영 시간" required>
                                    <OperatingTimeField
                                        value={{
                                            openTime: values.openTime,
                                            closeTime: values.closeTime,
                                            timeUndecided: values.timeUndecided,
                                            operatingDays: values.operatingDays,
                                        }}
                                        onChange={(patch) => set(patch)}
                                        fieldId={fieldId}
                                        shake={shake}
                                        errorOf={errorOf}
                                        messageOf={messageOf}
                                    />
                                </FormSection>

                                <FormSection id="target" title="주요 타깃 고객층" required>
                                    <div id={fieldId("ages")}>
                                        <p className="mb-3 text-[15px] font-semibold text-ink-800">
                                            연령대 <span className="ml-1 text-[13px] font-normal text-ink-300">복수 선택</span>
                                        </p>
                                        <div className={shake("ages")}>
                                            <ChipGroup multiple allLabel="전체" options={TARGET_AGES} value={values.targetAges}
                                                invalid={errorOf("ages")} onChange={(v) => set({ targetAges: v })} />
                                        </div>
                                        <FieldMessage message={messageOf("ages")} />
                                    </div>
                                    <div id={fieldId("gender")} className="mt-8">
                                        <p className="mb-3 text-[15px] font-semibold text-ink-800">성별</p>
                                        <div className={shake("gender")}>
                                            <ChipGroup multiple allLabel="전체" options={TARGET_GENDERS} value={values.targetGenders}
                                                invalid={errorOf("gender")} onChange={(v) => set({ targetGenders: v })} />
                                        </div>
                                        <FieldMessage message={messageOf("gender")} />
                                    </div>
                                </FormSection>

                                <FormSection id="note" title="추가 의견" hint="선택"
                                    description="분석할 때 함께 참고할 내용을 자유롭게 적어 주세요. 입력한 의견은 분석 요청과 함께 저장됩니다.">
                                    <div id={fieldId("note")} className={`${shake("note")} rounded-lg border p-4 ${values.extraNote.length > NOTE_MAX ? "border-danger" : "border-line focus-within:border-sub"}`}>
                                        <textarea
                                            {...register("extraNote")}
                                            rows={4}
                                            placeholder="텍스트를 입력하세요."
                                            className="w-full resize-none text-[15px] outline-none placeholder:text-ink-200"
                                        />
                                        <p className={`text-right text-[13px] ${values.extraNote.length > NOTE_MAX ? "text-danger" : "text-ink-300"}`}>
                                            {values.extraNote.length} / {NOTE_MAX}자
                                        </p>
                                    </div>
                                    {values.extraNote.length > NOTE_MAX && (
                                        <p className="mt-2 text-[13px] text-danger">{NOTE_MAX}자까지 입력할 수 있습니다. {values.extraNote.length - NOTE_MAX}자를 줄여 주세요.</p>
                                    )}
                                </FormSection>

                            </div>
                        </div>

                        {!collapsed && list.length > openIndex + 1 && (
                            <div className="mt-10 space-y-4">
                                {list.slice(openIndex + 1).map((v, k) => {
                                    const i = openIndex + 1 + k;
                                    return (
                                        <AnalysisSummaryRow key={i} index={i} open={false} lines={summaryLines(v)} done={doneOf(v)} total={REQUIRED_TOTAL}
                                            canRemove={list.length > 1} onOpen={() => openAnalysis(i)} onRemove={() => removeAnalysis(i)} />
                                    );
                                })}
                            </div>
                        )}

                        <div className="mt-6 flex flex-wrap items-center gap-5 rounded-2xl border border-dashed border-line px-6 py-5">
                            <button
                                type="button"
                                onClick={addAnalysis}
                                disabled={list.length >= MAX_ANALYSES || busy}
                                className="rounded-xl bg-main px-6 py-3 text-[17px] font-bold text-white shadow-md transition-colors hover:bg-sub disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-300 disabled:shadow-none"
                            >
                                + 새 분석 추가하기
                            </button>
                            <p className="text-[15px] text-ink-400">
                                {list.length >= MAX_ANALYSES
                                    ? `분석은 최대 ${MAX_ANALYSES}개까지 한 번에 요청할 수 있어요.`
                                    : `다른 상권·업종도 함께 보고 싶다면 분석을 추가하세요. (최대 ${MAX_ANALYSES}개)`}
                            </p>
                        </div>

                        {/* 스크롤하는 동안 화면 오른쪽 아래에 붙어 따라다니고, 폼 끝에서는 제자리에 멈춘다 (푸터를 덮지 않는다) */}
                        <div className="pointer-events-none sticky bottom-14 z-20 mt-6">
                            <LiquidSubmitButton
                                state={sent ? "ok" : busy ? "load" : "idle"}
                                disabled={busy || sent}
                                label={list.length > 1 ? `분석 ${list.length}개 시작하기 →` : "분석 시작하기 →"}
                                doneLabel="분석 요청 완료"
                                expanded={docked}
                            />
                        </div>
                        {/* 버튼의 원래 자리 표시 */}
                        <div ref={dockRef} aria-hidden className="h-px" />
                    </form>
                </div>
            </div>
        </>
    );
}
