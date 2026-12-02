"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
    formatWon,
    getMySubscription,
    isPremium,
    METHOD_LABEL,
    PREMIUM_PRICE,
    subscribe,
    SubscriptionError,
    type PaymentMethod,
} from "../../_lib/subscription";

const METHODS: PaymentMethod[] = ["CARD", "KAKAOPAY", "NAVERPAY", "TOSSPAY"];
const LOGIN_URL = "/login?next=/subscription/checkout";

export default function Checkout() {
    const router = useRouter();
    const [method, setMethod] = useState<PaymentMethod>("CARD");
    const [agreeRenewal, setAgreeRenewal] = useState(false);
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loginRequired, setLoginRequired] = useState(false);

    const agreeAll = agreeRenewal && agreeTerms;
    const canPay = agreeAll && !paying;

    // 이미 구독 중이면 완료 페이지로
    useEffect(() => {
        getMySubscription()
            .then((r) => {
                if (isPremium(r.subscription)) router.replace("/subscription/complete");
            })
            .catch((e) => {
                // 로그인하지 않았으면 결제하지 않고 로그인 안내로 보낸다
                if (e instanceof SubscriptionError && e.status === 401) setLoginRequired(true);
            });
    }, [router]);

    // 로그인 안내를 잠깐 보여 준 뒤 로그인 화면으로 이동 (로그인 후 이 화면으로 돌아오도록 next 를 실어 보냄)
    useEffect(() => {
        if (!loginRequired) return;
        const timer = setTimeout(() => router.replace(LOGIN_URL), 1500);
        return () => clearTimeout(timer);
    }, [loginRequired, router]);

    const handleAgreeAll = (checked: boolean) => {
        setAgreeRenewal(checked);
        setAgreeTerms(checked);
    };

    const handlePay = async () => {
        if (!canPay) return;
        setPaying(true);
        setError(null);
        try {
            await subscribe(method);
            router.push("/subscription/complete");
        } catch (e) {
            if (e instanceof SubscriptionError && e.status === 409) {
                router.replace("/subscription/complete");
                return;
            }
            if (e instanceof SubscriptionError && e.status === 401) {
                setLoginRequired(true);
            } else {
                setError("결제를 완료하지 못했어요. 잠시 후 다시 시도해 주세요.");
            }
            setPaying(false);
        }
    };

    if (loginRequired) {
        return (
            <main className="flex min-h-[calc(100vh-80px)] flex-col items-center justify-center gap-[24px] px-[24px] text-center">
                <h1 className="text-[32px] leading-[42px] font-bold text-[#111]">로그인이 필요해요</h1>
                <p className="text-[16px] text-[#6b6b6b]">로그인 화면으로 이동할게요. 로그인하면 결제 화면으로 돌아와요.</p>
                <Link
                    href={LOGIN_URL}
                    className="flex h-[56px] items-center rounded-full border border-[#d5dae2] bg-white px-[28px] text-[16px] font-semibold text-[#13284a] hover:bg-[#f7f9fb]"
                >
                    지금 로그인하기
                </Link>
            </main>
        );
    }

    return (
        <main className="pt-[176px] pb-[160px] px-[40px]">
            <div className="text-center">
                <h1 className="text-[48px] leading-[60px] font-bold text-[#111]">결제하기</h1>
                <p className="mt-[16px] text-[18px] leading-[28px] text-[#6b6b6b]">
                    Premium 구독을 시작하기 전에 결제 정보를 확인해 주세요.
                </p>
            </div>

            <div className="mx-auto mt-[96px] flex w-full max-w-[1200px] items-start justify-center gap-[56px]">
                {/* 결제 폼 */}
                <div className="flex-1 min-w-0">
                    <SectionTitle num="01" title="결제 수단" />
                    <div role="radiogroup" aria-label="결제 수단" className="mt-[28px] grid grid-cols-2 gap-[24px]">
                        {METHODS.map((m) => {
                            const selected = method === m;
                            return (
                                <button
                                    key={m}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setMethod(m)}
                                    className={`flex h-[72px] items-center gap-[16px] rounded-[12px] px-[24px] text-left transition-colors cursor-pointer ${
                                        selected
                                            ? "border-[2px] border-[#13284a] bg-[#f0f8f7]"
                                            : "border border-[#e3e8ef] bg-white hover:bg-[#f7f9fb]"
                                    }`}
                                >
                                    <span
                                        className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border-[1.5px] ${
                                            selected ? "border-[#13284a]" : "border-[#c9d1dc]"
                                        }`}
                                    >
                                        {selected && <span className="h-[10px] w-[10px] rounded-full bg-[#13284a]" />}
                                    </span>
                                    <span
                                        className={`text-[18px] ${
                                            selected ? "font-bold text-[#111]" : "text-[#4a4a4a]"
                                        }`}
                                    >
                                        {METHOD_LABEL[m]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <hr className="mt-[64px] border-[#e5e9ef]" />

                    <div className="mt-[56px]">
                        <SectionTitle num="02" title="결제 동의" />
                        <div className="mt-[28px]">
                            <CheckItem checked={agreeAll} onChange={handleAgreeAll} label="전체 동의" strong />
                        </div>
                        <hr className="my-[20px] border-[#e5e9ef]" />
                        <div className="flex flex-col gap-[16px]">
                            <CheckItem
                                checked={agreeRenewal}
                                onChange={setAgreeRenewal}
                                label="(필수) 정기결제 · 자동 갱신에 동의해요"
                            />
                            <CheckItem
                                checked={agreeTerms}
                                onChange={setAgreeTerms}
                                label="(필수) 결제 서비스 이용약관에 동의해요"
                            />
                        </div>
                    </div>
                </div>

                {/* 주문 요약 */}
                <aside className="sticky top-[120px] w-[440px] shrink-0 rounded-[20px] border border-[#e9edf2] bg-[#f7f9fb] p-[36px]">
                    <h2 className="text-[24px] leading-[32px] font-bold text-[#111]">주문 요약</h2>

                    <dl className="mt-[28px] flex flex-col gap-[16px]">
                        <Row label="상품" value="StartFit Premium" />
                        <Row label="이용 기간" value="월 구독 · 자동 갱신" />
                        <Row label="결제 수단" value={METHOD_LABEL[method]} />
                    </dl>

                    <hr className="mt-[28px] border-[#e5e9ef]" />

                    <div className="mt-[28px] flex items-center justify-between">
                        <span className="text-[18px] font-bold text-[#111]">결제 금액</span>
                        <span className="text-[32px] leading-[40px] font-bold text-[#13284a]">
                            {formatWon(PREMIUM_PRICE)}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={handlePay}
                        disabled={!canPay}
                        className="mt-[36px] flex h-[64px] w-full items-center justify-center rounded-full bg-linear-to-r from-[#13284a] to-[#2bb5a0] text-[18px] font-semibold text-white transition-opacity enabled:hover:opacity-90 enabled:cursor-pointer disabled:opacity-40"
                    >
                        {paying ? "결제 처리 중…" : "결제하기"}
                    </button>

                    {!agreeAll && !error && (
                        <p className="mt-[14px] text-center text-[14px] text-[#8a94a6]">
                            필수 항목에 모두 동의하면 결제할 수 있어요.
                        </p>
                    )}
                    {error && (
                        <p role="alert" className="mt-[14px] text-center text-[14px] text-[#d14343]">
                            {error}
                        </p>
                    )}
                </aside>
            </div>
        </main>
    );
}

function SectionTitle({ num, title }: { num: string; title: string }) {
    return (
        <h2 className="flex items-baseline gap-[12px] text-[28px] leading-[36px] font-bold">
            <span className="text-[#2bb5a0]">{num}</span>
            <span className="text-[#111]">{title}</span>
        </h2>
    );
}

function CheckItem({
    checked,
    onChange,
    label,
    strong = false,
}: {
    checked: boolean;
    onChange: (v: boolean) => void;
    label: string;
    strong?: boolean;
}) {
    return (
        <label className="flex w-fit items-center gap-[12px] cursor-pointer select-none">
            <input
                type="checkbox"
                className="peer sr-only"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
            />
            <span
                className={`flex h-[22px] w-[22px] items-center justify-center rounded-[6px] border-[1.5px] transition-colors peer-focus-visible:ring-[2px] peer-focus-visible:ring-[#2bb5a0] ${
                    checked ? "border-[#13284a] bg-[#13284a]" : "border-[#c9d1dc] bg-white"
                }`}
            >
                {checked && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M5 12l5 5 9-10" />
                    </svg>
                )}
            </span>
            <span className={`text-[17px] ${strong ? "font-bold text-[#111]" : "text-[#4a4a4a]"}`}>{label}</span>
        </label>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between">
            <dt className="text-[16px] text-[#8a94a6]">{label}</dt>
            <dd className="text-[16px] font-semibold text-[#111]">{value}</dd>
        </div>
    );
}