"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import { FieldMessage, goToField, shakeClass } from "@/components/form/FormMotion";
import { toLoginHref } from "@/lib/loginRedirect";
import DraftRestoreModal from "@/components/common/DraftRestoreModal";
import { loadDraft, removeDraft, saveDraft } from "@/lib/formDraft";
import useAuthStore from "@/stores/useAuthStore";
import { useForm, useWatch } from "react-hook-form";
import { ApiError, createAnalysisInput, type AnalysisInputCreateRequest } from "@/api/analysis/analysis.api";
import {
    AnalysisFormValues, AnalysisBatchItem, DEFAULT_VALUES, FORM_BATCH_KEY, FORM_DRAFT_KEY, FORM_RECENT_KEY, FORM_RESTORE_KEY, MAX_ANALYSES,
    OPERATING_DAYS, OPERATING_TIMES, SECTIONS, STORE_SIZES, TARGET_AGE_OPTIONS, TARGET_AGES, TARGET_GENDERS,
} from "./analysis.data";

// 연령대 버튼 안에 나이 범위를 함께 보여 준다. 값(서버에 보내는 글자)은 그대로 "청년" 등이다.
const TARGET_AGE_LABELS: Record<string, string> = {
    청년: "청년 (10~30대)",
    중년: "중년 (40~50대)",
    장년: "장년 (60대 이상)",
    상관없음: "전체", // 버튼 글자만 전체. 보내는 값은 그대로 "상관없음"
};
import AnalysisSummaryRow from "./AnalysisSummaryRow";
import BudgetForm from "./BudgetForm";
import ChipGroup from "./ChipGroup";
import FormSection from "./FormSection";
// import FranchiseField from "./FranchiseField"; // 프랜차이즈 입력 보류 (보관용 주석)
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
        // 전부 필수다. 빠진 칸은 버튼을 눌렀을 때 흔들리고 그 칸으로 이동한다.
        { name: "area", section: "area", message: "상권을 검색해서 선택해 주세요.", missing: v.areaCode === "" },
        { name: "industry", section: "industry", message: "업종 소분류를 선택해 주세요.", missing: v.industryCode === "" },
        { name: "deposit", section: "budget", message: v.budgetTouched ? "예산 최대를 1만원 이상으로 입력해 주세요." : "창업 예산 범위를 정해 주세요.", missing: !v.budgetTouched || !(v.depositMax >= 1) },
        { name: "size", section: "size", message: "매장 규모를 선택해 주세요.", missing: v.storeSize === "" },
        { name: "time", section: "time", message: "운영 시간을 선택해 주세요.", missing: v.operatingTimes.length === 0 },
        { name: "days", section: "time", message: "운영 요일을 선택해 주세요.", missing: v.operatingDays.length === 0 },
        { name: "ages", section: "target", message: "타깃 연령대를 선택해 주세요.", missing: v.targetAges.length === 0 },
        { name: "gender", section: "target", message: "타깃 성별을 선택해 주세요.", missing: v.targetGenders.length === 0 },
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


function summaryLines(v: AnalysisFormValues) {
    const money = (n: number) => (n >= 10000 ? `${(n / 10000).toLocaleString()}억` : `${n.toLocaleString()}만`);
    const size = STORE_SIZES.find((s) => s.value === v.storeSize);
    const time = v.operatingTimes.join(" · ");
    const days = v.operatingDays.join(" · ");
    const values: Record<string, string> = {
        area: v.areaName,
        industry: v.industryName,
        budget: v.budgetTouched && v.depositMax > 0 ? `${money(v.depositMin)}원 ~ ${money(v.depositMax)}원` : "",
        size: size ? `${size.label} (${size.desc})` : "",
        time: [time, days].filter(Boolean).join(" / "),
        target: [v.targetAges.includes("상관없음") ? "전체" : v.targetAges.join(" · "), v.targetGenders.includes("상관없음") ? "전체" : v.targetGenders.join(" · ")].filter(Boolean).join(" / "),
    };
    return SECTIONS.filter((s) => s.required || values[s.id]).map((s) => ({ label: s.label, value: values[s.id] ?? "" }));
}

// 연령대: "상관없음"을 고르거나 아무것도 없으면 "상관없음"을, 아니면 고른 목록을 보낸다
function toAges(ages: string[]): string[] | "상관없음" {
    return ages.length === 0 || ages.includes("상관없음") ? "상관없음" : ages;
}

// 연령대: 세 연령을 모두 고르면 "상관없음"(전체)도 함께 켠다 (다른 섹션의 전체 버튼과 같은 동작)
function withAllAges(next: string[]): string[] {
    return TARGET_AGES.every((a) => next.includes(a)) ? ["상관없음", ...TARGET_AGES] : next;
}

// 성별: 남성과 여성을 모두 고르면 "상관없음"(전체)도 함께 켠다 (연령대와 같은 방식)
function withAllGenders(next: string[]): string[] {
    return ["남성", "여성"].every((g) => next.includes(g)) ? ["상관없음", "남성", "여성"] : next;
}

// 타깃 성별: 남성과 여성을 둘 다 고르거나 "전체"를 고르면 "상관없음", 하나만 고르면 그 값을 보낸다
function toGender(genders: string[]): string {
    if (genders.includes("상관없음") || (genders.includes("남성") && genders.includes("여성"))) return "상관없음";
    return genders[0] ?? "";
}

// 명세 키 이름 그대로 보낸다. 계산에 안 쓰는 값(예산·규모·목적)도 값만 보낸다.
function toPayload(v: AnalysisFormValues): AnalysisInputCreateRequest {
    return {
        "상권_코드": Number(v.areaCode),
        "업종_소분류": v.industryCode,
        "영업_요일": v.operatingDays,
        "운영_시간대": v.operatingTimes,
        "타깃_성별": toGender(v.targetGenders),
        "타깃_연령대": toAges(v.targetAges),
        "예산_최소": v.depositMin,
        "예산_최대": v.depositMax,
        "매장_규모": v.storeSize,
        "분석_목적": v.businessStatus,
    };
}

// 예전 값(옛 시간대·연령대·요일 "미정", 옛 업종 방식 등)이 남아 있으면 지금 선택지에 있는 값만 되살린다
function restoreDraft(saved: Partial<AnalysisFormValues>): AnalysisFormValues {
    const merged = { ...freshValues(), ...saved };
    return {
        ...merged,
        budgetTouched: true,
        operatingTimes: merged.operatingTimes.filter((t) => OPERATING_TIMES.includes(t)),
        operatingDays: merged.operatingDays.filter((d) => OPERATING_DAYS.includes(d)),
        targetAges: merged.targetAges.filter((a) => TARGET_AGE_OPTIONS.includes(a)),
        targetGenders: merged.targetGenders.filter((g) => TARGET_GENDERS.includes(g)),
        businessStatus: "", // 분석 목적 입력 화면을 없앴다 (서버에는 빈 값을 보낸다)
    };
}

// 상권분석 작성 중인 내용 (임시 저장용): 분석 목록 전체 + 열려 있던 분석 번호
interface AnalysisDraft {
    items: Partial<AnalysisFormValues>[];
    openIndex: number;
}

// 아무것도 입력 안 한 분석인지 (처음 값과 모두 같은지)
const isBlankValues = (v: Partial<AnalysisFormValues>) => {
    const fresh = freshValues();
    return (Object.keys(fresh) as (keyof AnalysisFormValues)[]).every(
        (key) => JSON.stringify(v[key] ?? fresh[key]) === JSON.stringify(fresh[key]),
    );
};

export default function AnalysisFormContainer() {
    const { control, handleSubmit, setValue, reset } = useForm<AnalysisFormValues>({ defaultValues: DEFAULT_VALUES });

    const values = useWatch({ control }) as AnalysisFormValues;

    const [recent, setRecent] = useState<AnalysisFormValues | null>(null);
    useEffect(() => {
        try {
            const saved = localStorage.getItem(FORM_RECENT_KEY);
            if (saved) setRecent(restoreDraft(JSON.parse(saved) as Partial<AnalysisFormValues>));
        } catch {
            setRecent(null);
        }
    }, []);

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

    // ===== 작성 중인 내용 임시 저장 =====
    // 1) 처음 들어왔을 때 저장된 내용이 있으면 "이어서 할까요?" 팝업
    //    (결과 화면 "조건 수정"으로 왔거나 ?address= 로 왔으면 그쪽 흐름을 따르고 팝업은 안 띄움)
    // 2) 고르기 전(draftReady = false)에는 저장하지 않음 (빈 화면이 저장된 내용을 덮어쓰지 않게)
    // 3) 고른 뒤에는 바뀔 때마다 저장, 다 지우면 저장된 내용도 지움
    // 4) 분석 요청에 성공하면 지움 (onSubmit)
    // ※ 아래 "조건 수정" 되살리기 effect 보다 먼저 있어야 FORM_RESTORE_KEY 를 확인할 수 있음
    const userId = useAuthStore((state) => state.user?.user_id ?? null);
    const [savedDraft, setSavedDraft] = useState<AnalysisDraft | null>(null);
    const [draftReady, setDraftReady] = useState(false);

    useEffect(() => {
        if (userId === null || draftReady || savedDraft) return;
        let otherFlow = false;
        try {
            otherFlow = !!sessionStorage.getItem(FORM_RESTORE_KEY)
                || !!new URLSearchParams(window.location.search).get("address")?.trim();
        } catch {
            // 무시
        }
        const draft = otherFlow ? null : loadDraft<AnalysisDraft>("analysis", userId);
        if (draft && Array.isArray(draft.items) && draft.items.some((item) => !isBlankValues(item))) setSavedDraft(draft);
        else setDraftReady(true);
    }, [userId, draftReady, savedDraft]);

    // 결과 화면에서 "조건 수정"으로 들어왔으면 직전에 제출한 입력값을 채워 둔다.
    // useWatch 가 구독을 시작한 뒤에 reset 해야 values 가 따라 바뀐다 (그래서 이 위치).
    useEffect(() => {
        try {
            const target = sessionStorage.getItem(FORM_RESTORE_KEY);
            if (!target) return;
            sessionStorage.removeItem(FORM_RESTORE_KEY);
            const saved = sessionStorage.getItem(FORM_DRAFT_KEY);
            if (!saved) return;
            const parsed = JSON.parse(saved);
            if (!Array.isArray(parsed.items)) {
                reset(restoreDraft(parsed as Partial<AnalysisFormValues>));
                return;
            }
            const items = (parsed.items as Partial<AnalysisFormValues>[]).map(restoreDraft);
            const index = Math.max(0, (parsed.ids as string[]).indexOf(target));
            setAnalyses(items);
            setOpenIndex(index);
            reset(items[index]);
        } catch {
            // 저장된 값이 없거나 깨졌으면 빈 입력창으로 둔다
        }
    }, [reset]);

    const lenis = useLenis();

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
            setMarkedNames([]);
            setMotion("hidden");
        };
        switching.current = true;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            finish();
            switching.current = false;
            return;
        }
        // 1) 입력 폼이 세로로 쓰윽 접힌다 (헤더는 그대로)  2) 접힌 뒤에 요약 줄로 바뀐다
        setMotion("closing");
        window.setTimeout(() => {
            finish();
            window.setTimeout(() => {
                switching.current = false;
                syncDock();
            }, 300);
        }, 400);
    };
    const list = collapsed ? analyses : analyses.map((a, i) => (i === openIndex ? values : a));

    // 입력이 바뀔 때마다 임시 저장 (고르기 전에는 저장 안 함)
    const listJson = JSON.stringify(list);
    useEffect(() => {
        if (userId === null || !draftReady) return;
        const items = JSON.parse(listJson) as AnalysisFormValues[];
        if (items.every(isBlankValues)) removeDraft("analysis", userId);
        else saveDraft("analysis", userId, { items, openIndex } satisfies AnalysisDraft);
    }, [listJson, openIndex, userId, draftReady]);

    // 팝업 "이어서 작성" → 저장된 분석 목록 다시 채우기 (예산을 건드렸는지는 저장된 값 그대로)
    const handleDraftContinue = () => {
        if (!savedDraft) return;
        const items = savedDraft.items.map((item) => ({ ...restoreDraft(item), budgetTouched: item.budgetTouched ?? false }));
        const index = Math.min(Math.max(0, savedDraft.openIndex), items.length - 1);
        setAnalyses(items);
        setOpenIndex(index);
        setCollapsed(false);
        reset(items[index]);
        setDraftReady(true);
        setSavedDraft(null);
    };

    // 팝업 "새로 작성" → 저장된 내용 지우고 빈 칸으로
    const handleDraftNew = () => {
        if (userId !== null) removeDraft("analysis", userId);
        setDraftReady(true);
        setSavedDraft(null);
    };

    useEffect(() => {
        if (!focusRequest) return;
        const smoothTo = (top: number) => {
            if (lenis) lenis.scrollTo(Math.max(0, top), { duration: 0.6, force: true });
            else scrollToY(top);
        };
        const timer = window.setTimeout(() => {
            if (focusRequest.id.startsWith("analysis-field-")) {
                const el = document.getElementById(focusRequest.id);
                const heading = el?.closest("section")?.querySelector("h2") ?? el;
                const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 90;
                if (heading) smoothTo(heading.getBoundingClientRect().top + window.scrollY - headerHeight - 80);
                window.setTimeout(() => (el?.querySelector("input, textarea, select") as HTMLElement | null)?.focus({ preventScroll: true }), 650);
            } else {
                const el = document.getElementById(focusRequest.id);
                if (el) smoothTo(el.getBoundingClientRect().top + window.scrollY - 128);
            }
            // 처리한 이동 요청은 비워서, 다시 들어왔을 때 예전 칸으로 스크롤하지 않게
            setFocusRequest(null);
        }, focusRequest.delay);
        return () => window.clearTimeout(timer);
    }, [focusRequest, lenis]);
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
            if (userId !== null) removeDraft("analysis", userId); // 분석 요청했으니 작성 중인 내용 지우기
            // 한 번에 만든 분석들을 결과 화면의 탭으로 보여 주려고 남긴다
            try {
                const batch: AnalysisBatchItem[] = all.map((v, i) => ({
                    id: String(ids[i]),
                    areaCode: v.areaCode,
                    areaName: v.areaName,
                    industryName: v.industryName,
                    industryCode: v.industryCode,
                }));
                sessionStorage.setItem(FORM_BATCH_KEY, JSON.stringify(batch));
            } catch {
                // 저장소를 못 써도 분석 진행에는 영향 없음
            }
            // "조건 수정"으로 돌아올 때 되살릴 수 있게 입력값을 남긴다
            try {
                sessionStorage.setItem(FORM_DRAFT_KEY, JSON.stringify({ items: all, ids: ids.map(String) }));
                localStorage.setItem(FORM_RECENT_KEY, JSON.stringify(data));
            } catch {
                // 저장소를 못 써도 분석 진행에는 영향 없음
            }
            // 선택한 상권·업종을 URL 에 남긴다 (새로고침해도 결과 페이지가 같은 상권을 그린다)
            // 업종 코드는 결과 화면이 이 업종의 점포(지도 마커)를 부를 때 쓴다
            const query = new URLSearchParams({
                area: data.areaCode,
                areaName: data.areaName,
                industry: data.industryName,
                industryCode: data.industryCode,
            });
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
            } else if (e instanceof ApiError && e.status === 400) {
                alert("존재하지 않는 상권입니다.");
            } else if (e instanceof ApiError && e.status === 503) {
                alert("잠시 후 다시 시도해 주세요.");
            } else {
                // 422 는 서버가 준 detail 메시지를 그대로 보여 준다
                alert(e instanceof Error ? e.message : "분석 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.");
            }
            setSubmitting(false);
        }
    };

    return (
        <>
            {savedDraft && <DraftRestoreModal onContinue={handleDraftContinue} onNew={handleDraftNew} />}
            <section className="relative overflow-hidden bg-navy-950 px-[5%] pt-20">
                <div
                    aria-hidden
                    className="absolute inset-0 bg-[url('/assets/images/analysis/hero-bg.jpg')] bg-cover bg-center"
                />
                <div aria-hidden className="absolute inset-0 bg-linear-to-r from-navy-950 via-navy-950/70 to-transparent" />
                <div className="relative mx-auto flex h-[300px] w-full max-w-[1440px] items-center justify-between">
                    <div>
                        <h1 className="text-[52px] font-bold tracking-tight text-white">
                            어디에서, 어떤 가게를 <span className="text-mint">열고 싶으세요?</span>
                        </h1>
                        <p className="mt-6 text-[18px] text-mist-100">5분이면 상권 분석과 지원사업 매칭 결과를 받아볼 수 있습니다.</p>
                    </div>
                    <ProgressCard done={done} total={REQUIRED_TOTAL} />
                </div>
            </section>

            <div className="bg-white px-[5%] overflow-x-clip">
                <div className="mx-auto flex w-full max-w-[1440px] gap-16 pb-48">
                    <div className={`sticky top-0 flex h-screen shrink-0 items-center self-start transition-opacity duration-300 ${collapsed ? "pointer-events-none opacity-30" : ""}`}>
                        <SectionNav key={openIndex} index={openIndex} done={done} total={REQUIRED_TOTAL}
                            missingSections={missing.map((f) => f.section)} />
                    </div>

                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        // 다 채우기 전에는 입력칸에서 Enter 를 눌러도 제출되지 않게 한다
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && e.target instanceof HTMLInputElement && missing.length > 0) e.preventDefault();
                        }}
                        noValidate
                        className="min-w-0 flex-1 pt-10 font-noto"
                    >
                        <div id="analysis-list" className="scroll-mt-32 space-y-4">
                            {/* 목록은 같은 자리에 같은 키로 둔다. 열린 분석 자리만 헤더(열림) ↔ 요약 줄(접힘)로 바뀐다 */}
                            {list.slice(0, openIndex).map((v, i) => (
                                <AnalysisSummaryRow key={i} index={i} open={false} lines={summaryLines(v)} done={doneOf(v)} total={REQUIRED_TOTAL}
                                    canRemove={list.length > 1} onOpen={() => openAnalysis(i)} onRemove={() => removeAnalysis(i)} />
                            ))}
                            {collapsed ? (
                                <AnalysisSummaryRow key={`row-${openIndex}`} index={openIndex} open={false} lines={summaryLines(list[openIndex])}
                                    done={doneOf(list[openIndex])} total={REQUIRED_TOTAL} canRemove={list.length > 1}
                                    onOpen={() => openAnalysis(openIndex)} onRemove={() => removeAnalysis(openIndex)} />
                            ) : (
                                <div id="analysis-open" className="scroll-mt-32">
                                    <AnalysisSummaryRow index={openIndex} open lines={summaryLines(values)} done={done} total={REQUIRED_TOTAL}
                                        canRemove={list.length > 1} onOpen={collapseAll} onRemove={() => removeAnalysis(openIndex)}
                                        bodyVisible={motion === "closing"} />
                                </div>
                            )}
                        </div>

                        <div
                            className={`grid transition-[grid-template-rows,opacity] ease-in-out ${
                                motion === "closing" ? "duration-[400ms]" : "duration-700"
                            } ${motion === "open" || motion === "opening" ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                        >
                            <div key={openIndex} className={`relative min-h-0 ${motion === "open" ? "" : "overflow-hidden"}`}>
                                {recent && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            reset(recent);
                                            setMarkedNames([]);
                                        }}
                                        disabled={busy}
                                        className="absolute right-0 top-6 z-10 rounded-xl border border-line bg-white px-5 py-3 text-[16px] font-semibold text-ink-700 transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        최근 같은 설정으로 작성하기
                                    </button>
                                )}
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
                                            value={{ code: values.industryCode, name: values.industryName }}
                                            invalid={errorOf("industry")}
                                            onChange={(v) => set({ industryCode: v.code, industryName: v.name })}
                                        />
                                    </div>
                                    <FieldMessage message={messageOf("industry")} />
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
                                            operatingTimes: values.operatingTimes,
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
                                        <p className="mb-3 text-[17px] font-semibold text-ink-800">
                                            연령대 <span className="ml-1 text-[13px] font-normal text-ink-300">복수 선택</span>
                                        </p>
                                        <div className={shake("ages")}>
                                            <ChipGroup multiple allLabel="전체" options={TARGET_AGES} labels={TARGET_AGE_LABELS} value={values.targetAges}
                                                invalid={errorOf("ages")} onChange={(v) => set({ targetAges: withAllAges(v) })} />
                                        </div>
                                        <FieldMessage message={messageOf("ages")} />
                                    </div>
                                    <div id={fieldId("gender")} className="mt-8">
                                        <p className="mb-3 text-[17px] font-semibold text-ink-800">
                                            성별 <span className="ml-1 text-[13px] font-normal text-ink-300">복수 선택</span>
                                        </p>
                                        <div className={shake("gender")}>
                                            {/* 성별은 하나만 고른다 (남성 · 여성 · 상관없음) */}
                                            <ChipGroup multiple allLabel="전체" options={["남성", "여성"]} value={values.targetGenders}
                                                invalid={errorOf("gender")} onChange={(v) => set({ targetGenders: withAllGenders(v) })} />
                                        </div>
                                        <FieldMessage message={messageOf("gender")} />
                                    </div>
                                </FormSection>

                            </div>
                        </div>

                        {list.length > openIndex + 1 && (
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

                        <div className="mt-6">
                            <button
                                type="button"
                                onClick={addAnalysis}
                                disabled={list.length >= MAX_ANALYSES || busy}
                                aria-label="새 분석 추가하기"
                                className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-surface px-6 py-8 transition-colors hover:bg-surface-light disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span className="flex size-12 items-center justify-center rounded-full bg-white text-ink-500 shadow-sm">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                                        <path d="M12 5v14M5 12h14" />
                                    </svg>
                                </span>
                                <span className="text-[15px] font-semibold text-ink-700">새 분석 추가하기</span>
                            </button>
                            <p className="mt-2.5 text-center text-[14px] text-ink-400">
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
