"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
    formatDate,
    formatWon,
    getMySubscription,
    isPremium,
    PREMIUM_PRICE,
    type Subscription,
} from "../_lib/subscription";

const FEATURES = [
    "기획서 AI 검토 · 6개 항목 채점",
    "항목별 근거와 보완점 제안",
    "검토 보고서 PDF 내려받기",
    "검토 이력 보관 · 다시 내려받기",
];

const GRADIENT_BTN =
    "flex items-center justify-center gap-[8px] w-full h-[64px] rounded-full bg-linear-to-r from-[#13284a] to-[#2bb5a0] text-[18px] font-semibold text-white transition-opacity hover:opacity-90";

export default function SubscriptionIntro() {
    const [sub, setSub] = useState<Subscription | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        getMySubscription()
            .then((r) => alive && setSub(r.subscription))
            .catch(() => {})
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, []);

    const premium = isPremium(sub);

    return (
        <main className="pt-[176px] pb-[160px] px-[24px]">
            <div className="text-center">
                <h1 className="text-[48px] leading-[60px] font-bold text-[#111]">Startfit
                    <span className="text-[#0b7468]"> Premium</span>
                </h1>
                <p className="mt-[16px] text-[18px] leading-[28px] text-[#6b6b6b]">
                    기획서 AI 검토와 PDF 보고서는 Premium 구독으로 이용할 수 있어요.
                </p>
            </div>

            <section className="mx-auto mt-[96px] w-full max-w-[840px] rounded-[24px] border border-[#e9edf2] bg-[#f7f9fb] p-[44px]">
                <h2 className="text-[28px] leading-[36px] font-bold text-[#111]">Premium</h2>
                <p className="mt-[8px] text-[16px] leading-[24px] text-[#4a4a4a]">
                    기획서를 AI로 검토하고 보고서로 받아보세요.
                </p>

                <p className="mt-[28px] flex items-end gap-[12px]">
                    <span className="text-[56px] leading-[64px] font-bold text-[#111]">{formatWon(PREMIUM_PRICE)}</span>
                    <span className="mb-[8px] text-[18px] text-[#6b6b6b]">/ 월</span>
                </p>

                <hr className="mt-[28px] border-[#e5e9ef]" />

                <ul className="mt-[28px] flex flex-col gap-[18px] pl-[30px]">
                    <li className="text-[18px] leading-[26px] text-[#6b6b6b]">무료 기능 전체</li>
                    {FEATURES.map((f) => (
                        <li key={f} className="text-[18px] leading-[26px] font-semibold text-[#111]">
                            {f}
                        </li>
                    ))}
                </ul>

                <div className="mt-[56px]">
                    {loading ? (
                        <div className="h-[64px] w-full rounded-full bg-[#e5e9ef] animate-pulse" />
                    ) : premium ? (
                        <div className="flex flex-col gap-[16px]">
                            <p className="text-center text-[16px] leading-[24px] text-[#0b7468]">
                                이미 Premium을 이용하고 있어요 ·{" "}
                                {sub?.cancelAtPeriodEnd
                                    ? `${formatDate(sub?.periodEnd)}까지 이용 후 해지돼요`
                                    : `다음 결제일 ${formatDate(sub?.periodEnd)}`}
                            </p>
                            <Link href="/report-job" className={GRADIENT_BTN}>
                                기획서 올리러 가기 <span aria-hidden>→</span>
                            </Link>
                        </div>
                    ) : (
                        <Link href="/subscription/checkout" className={GRADIENT_BTN}>
                            Premium 구독하기 <span aria-hidden>→</span>
                        </Link>
                    )}
                </div>
            </section>
        </main>
    );
}