"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
    formatDate,
    formatWon,
    getMySubscription,
    isPremium,
    METHOD_LABEL,
    type MySubscription,
} from "../../_lib/subscription";

export default function SubscriptionComplete() {
    const [data, setData] = useState<MySubscription | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let alive = true;
        getMySubscription()
            .then((r) => alive && setData(r))
            .catch(() => alive && setFailed(true))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, []);

    if (loading) {
        return (
            <main className="flex min-h-[calc(100vh-80px)] items-center justify-center">
                <p className="text-[16px] text-[#8a94a6]">구독 정보를 불러오는 중이에요…</p>
            </main>
        );
    }

    const sub = data?.subscription ?? null;
    const payment = data?.latestPayment ?? null;

    // 구독 정보가 없거나 불러오지 못한 경우
    if (failed || !isPremium(sub)) {
        return (
            <main className="flex min-h-[calc(100vh-80px)] flex-col items-center justify-center gap-[24px] px-[24px] text-center">
                <h1 className="text-[32px] leading-[42px] font-bold text-[#111]">
                    {failed ? "구독 정보를 불러오지 못했어요" : "아직 구독 중인 Premium이 없어요"}
                </h1>
                <p className="text-[16px] text-[#6b6b6b]">
                    {failed ? "잠시 후 다시 시도해 주세요." : "Premium을 구독하고 기획서 AI 검토를 시작해 보세요."}
                </p>
                <Link
                    href="/subscription"
                    className="flex h-[56px] items-center rounded-full border border-[#d5dae2] bg-white px-[28px] text-[16px] font-semibold text-[#13284a] hover:bg-[#f7f9fb]"
                >
                    Premium 안내로 가기
                </Link>
            </main>
        );
    }

    return (
        <main className="pt-[160px] pb-[160px] px-[24px]">
            <div className="flex flex-col items-center text-center">
                <span className="flex h-[112px] w-[112px] items-center justify-center rounded-full bg-linear-to-b from-[#5ef0dc] to-[#1fae9a] shadow-[0_12px_32px_rgba(31,174,154,0.35)] animate-in zoom-in-50 fade-in duration-500">
                    <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                </span>

                <h1 className="mt-[48px] text-[48px] leading-[60px] font-bold text-[#111]">Premium 구독이 시작됐어요</h1>
                <p className="mt-[16px] text-[18px] leading-[28px] text-[#6b6b6b]">
                    이제 기획서를 올리고 AI 검토와 PDF 보고서를 받아볼 수 있어요.
                </p>
            </div>

            <dl className="mx-auto mt-[56px] flex w-full max-w-[720px] flex-col gap-[20px] rounded-[20px] bg-[#f7f9fb] px-[40px] py-[36px]">
                <Row label="구독 상품" value="StartFit Premium" />
                <Row label="결제 금액" value={formatWon(payment?.amount)} />
                <Row label="결제 수단" value={payment?.method ? METHOD_LABEL[payment.method] : "-"} />
                <Row
                    label={sub?.cancelAtPeriodEnd ? "이용 종료일" : "다음 결제일"}
                    value={formatDate(sub?.periodEnd)}
                />
            </dl>

            <div className="mt-[40px] flex items-center justify-center gap-[12px]">
                <Link
                    href="/report-job"
                    className="flex h-[64px] items-center gap-[8px] rounded-full bg-linear-to-r from-[#13284a] to-[#2bb5a0] px-[40px] text-[18px] font-semibold text-white transition-opacity hover:opacity-90"
                >
                    기획서 올리러 가기 <span aria-hidden>→</span>
                </Link>
                <Link
                    href="/my-page"
                    className="flex h-[64px] items-center rounded-full border border-[#e3e8ef] bg-white px-[32px] text-[18px] font-semibold text-[#111] transition-colors hover:bg-[#f7f9fb]"
                >
                    구독 관리 (마이페이지)
                </Link>
            </div>
        </main>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between">
            <dt className="text-[17px] text-[#6b6b6b]">{label}</dt>
            <dd className="text-[17px] font-semibold text-[#111]">{value}</dd>
        </div>
    );
}