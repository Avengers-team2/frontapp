"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown } from "lucide-react";
import Link from "next/link";
import { SubmitEvent, useState } from "react";
import {
    cancelSubscription,
    getMySubscription,
    isPremium,
    METHOD_LABEL,
} from "../../../subscription/_lib/subscription";
import MyPageSideNav from "../../_component/MyPageSideNav";
import MyPageToast from "../../_component/MyPageToast";
import useToast from "../../_component/useToast";
import { inputClass, labelClass, secondaryButtonClass, sectionTitleClass } from "../../edit/_component/fieldStyle";

// 2026-12-30 형식
const toDate = (iso: string | null | undefined) => {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// 9,900원 형식
const toWon = (amount: number | null | undefined) =>
    amount == null || Number.isNaN(amount) ? "-" : `${amount.toLocaleString("ko-KR")}원`;

// 숫자만 남기고 최대 길이까지 자르기
const digits = (value: string, max: number) => value.replace(/\D/g, "").slice(0, max);

// 등록된 카드 (가짜 결제라 서버·브라우저 어디에도 저장하지 않고 화면 상태로만 둠)
interface SavedCard {
    last4: string;
    expiry: string; // MM/YY
    isDefault: boolean;
}

const labelTextClass = "text-[17px] font-semibold leading-normal text-ink-900";
const smallLabelClass = "text-[15px] leading-normal text-ink-400";

// 결제정보 수정 화면 (구독 정보 / 결제 수단 / 결제 내역)
export default function PaymentInfoContainer() {
    const queryClient = useQueryClient();
    const { message, showToast } = useToast();

    // 내 구독 · 최근 결제 (프로필 Premium 배지와 같은 키)
    const { data, isLoading } = useQuery({
        queryKey: ["mySubscription"],
        queryFn: getMySubscription,
    });
    const subscription = data?.subscription ?? null;
    const latestPayment = data?.latestPayment ?? null;
    const premium = isPremium(subscription);
    const cancelScheduled = premium && !!subscription?.cancelAtPeriodEnd;

    // 구독 해지 (이용 종료일까지는 계속 사용)
    const cancelMutation = useMutation({
        mutationFn: cancelSubscription,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["mySubscription"] });
            showToast("구독 해지를 신청했어요");
        },
        onError: (error) => window.alert(error.message),
    });

    const handleCancel = () => {
        if (!window.confirm(`구독을 해지할까요?\n${toDate(subscription?.periodEnd)}까지는 계속 이용할 수 있어요.`)) return;
        cancelMutation.mutate();
    };

    // 결제 수단 입력값
    const [cardNumber, setCardNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [cvc, setCvc] = useState("");
    const [owner, setOwner] = useState("");
    const [birth, setBirth] = useState("");
    const [makeDefault, setMakeDefault] = useState(true);
    const [savedCard, setSavedCard] = useState<SavedCard | null>(null);

    // 0000 - 0000 - 0000 - 0000
    const handleCardNumber = (value: string) => {
        const d = digits(value, 16);
        setCardNumber(d.match(/.{1,4}/g)?.join(" - ") ?? "");
    };

    // MM / YY
    const handleExpiry = (value: string) => {
        const d = digits(value, 4);
        setExpiry(d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d);
    };

    const resetForm = () => {
        setCardNumber("");
        setExpiry("");
        setCvc("");
        setOwner("");
        setBirth("");
        setMakeDefault(true);
    };

    const handleSave = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        const number = digits(cardNumber, 16);
        const exp = digits(expiry, 4);
        const month = Number(exp.slice(0, 2));

        if (number.length !== 16) return window.alert("카드 번호 16자리를 입력해 주세요.");
        if (exp.length !== 4 || month < 1 || month > 12) return window.alert("유효기간을 MM / YY 형식으로 입력해 주세요.");
        if (cvc.length !== 3) return window.alert("CVC 3자리를 입력해 주세요.");
        if (!owner.trim()) return window.alert("카드 소유자 이름을 입력해 주세요.");
        if (birth.length !== 6) return window.alert("생년월일 6자리를 입력해 주세요.");

        // 가짜 결제: 끝 4자리 · 유효기간만 화면에 표시
        setSavedCard({ last4: number.slice(-4), expiry: `${exp.slice(0, 2)}/${exp.slice(2)}`, isDefault: makeDefault });
        resetForm();
        showToast("결제 수단을 저장했어요");
    };

    // 등록된 결제 수단 표시 (새로 저장한 카드 > 최근 결제 수단)
    const registeredLabel = savedCard
        ? `카드 •••• •••• •••• ${savedCard.last4}`
        : latestPayment?.method
            ? METHOD_LABEL[latestPayment.method]
            : null;

    return (
        <main className="mx-auto w-[90%] max-w-[1440px] pb-20 pt-43">
            <MyPageToast message={message} compact />

            <section className="border-b border-ink-900 pb-17.5">
                <p className="text-[15px] leading-normal text-ink-400">
                    <Link href="/">홈</Link>
                    {" › "}
                    <Link href="/my-page">마이페이지</Link>
                    {" › "}결제정보 수정
                </p>
                <h1 className="mt-3 text-5xl font-bold leading-[1.3] text-ink-900">결제정보 수정</h1>
            </section>

            <div className="mt-13.5 flex">
                <aside className="w-91.5 shrink-0 pl-6 pt-12">
                    <MyPageSideNav activeHref="/my-page/payment" />
                </aside>

                <div className="min-w-0 flex-1 pl-2 pt-10">
                    {/* 구독 정보 */}
                    <section>
                        <h2 className={sectionTitleClass}>구독 정보</h2>

                        {isLoading ? (
                            <p className="mt-9 text-lg text-ink-400">불러오는 중이에요...</p>
                        ) : premium ? (
                            <div className="mt-9 rounded-2xl border border-line bg-[#F6FBFA] px-9 py-8">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Crown className="size-7 text-sub-700" strokeWidth={2} />
                                        <p className="text-[28px] font-bold leading-normal text-ink-900">Premium</p>
                                        <span className={`px-2.5 py-0.5 text-[15px] font-semibold ${cancelScheduled ? "bg-danger-bg text-danger" : "bg-[#DDF9F4] text-sub-700"}`}>
                                            {cancelScheduled ? "해지 예정" : "이용 중"}
                                        </span>
                                    </div>
                                    {!cancelScheduled && (
                                        <button
                                            type="button"
                                            onClick={handleCancel}
                                            disabled={cancelMutation.isPending}
                                            className="flex h-12 items-center rounded-full border border-danger bg-white px-7 text-lg font-semibold text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-60"
                                        >
                                            {cancelMutation.isPending ? "해지 중" : "구독 해지"}
                                        </button>
                                    )}
                                </div>

                                <div className="mt-8 grid grid-cols-3">
                                    <div>
                                        <p className={smallLabelClass}>결제 금액</p>
                                        <p className="mt-1.5 text-xl font-bold text-ink-900">월 {toWon(latestPayment?.amount)}</p>
                                    </div>
                                    <div>
                                        <p className={smallLabelClass}>{cancelScheduled ? "이용 종료일" : "다음 결제일"}</p>
                                        <p className="mt-1.5 text-xl font-bold text-ink-900">{toDate(subscription?.periodEnd)}</p>
                                    </div>
                                    <div>
                                        <p className={smallLabelClass}>이용 시작일</p>
                                        <p className="mt-1.5 text-xl font-bold text-ink-900">{toDate(subscription?.periodStart)}</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-9 flex items-center justify-between rounded-2xl border border-line bg-[#F6FBFA] px-9 py-8">
                                <p className="text-xl text-ink-700">이용 중인 구독이 없어요.</p>
                                <Link href="/subscription" className="flex h-12 items-center rounded-full bg-main-dark px-7 text-lg font-semibold text-white">
                                    Premium 구독하기
                                </Link>
                            </div>
                        )}
                    </section>

                    <div className="mt-16 h-[1.2px] bg-line-gray" />

                    {/* 결제 수단 */}
                    <form onSubmit={handleSave} className="mt-15">
                        <h2 className={sectionTitleClass}>결제 수단</h2>

                        <p className={`mt-9 ${labelTextClass}`}>등록된 결제 수단</p>
                        <div className="mt-3 flex h-16 items-center justify-between rounded-xl border-[1.2px] border-line-strong bg-white px-4.75">
                            {registeredLabel ? (
                                <div className="flex items-center gap-4">
                                    <span className="rounded-md bg-main-dark px-2.5 py-1.5 text-[11px] font-bold leading-none text-white">CARD</span>
                                    <span className="text-xl text-ink-900">{registeredLabel}</span>
                                    {(savedCard ? savedCard.isDefault : true) && (
                                        <span className="bg-[#DDF9F4] px-2 py-0.5 text-[15px] font-semibold text-sub-700">기본</span>
                                    )}
                                </div>
                            ) : (
                                <span className="text-xl text-ink-400">등록된 결제 수단이 없어요.</span>
                            )}
                            {savedCard && <span className="text-[15px] text-ink-400">만료 {savedCard.expiry}</span>}
                        </div>
                        <p className="mt-3 text-[15px] leading-normal text-ink-400">결제 수단을 바꾸면 다음 결제일부터 새 카드로 결제돼요.</p>

                        <label className="mt-9 block">
                            <span className={labelClass}>카드 번호</span>
                            <input
                                inputMode="numeric"
                                value={cardNumber}
                                onChange={(e) => handleCardNumber(e.target.value)}
                                placeholder="0000 - 0000 - 0000 - 0000"
                                className={`mt-3 ${inputClass}`}
                            />
                        </label>

                        <div className="mt-7 grid grid-cols-2 gap-5">
                            <label className="block">
                                <span className={labelClass}>유효기간</span>
                                <input
                                    inputMode="numeric"
                                    value={expiry}
                                    onChange={(e) => handleExpiry(e.target.value)}
                                    placeholder="MM / YY"
                                    className={`mt-3 ${inputClass}`}
                                />
                            </label>
                            <label className="block">
                                <span className={labelClass}>CVC</span>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    value={cvc}
                                    onChange={(e) => setCvc(digits(e.target.value, 3))}
                                    placeholder="카드 뒷면 3자리"
                                    className={`mt-3 ${inputClass}`}
                                />
                            </label>
                            <label className="block">
                                <span className={labelClass}>카드 소유자 이름</span>
                                <input
                                    value={owner}
                                    onChange={(e) => setOwner(e.target.value)}
                                    placeholder="홍길동"
                                    className={`mt-3 ${inputClass}`}
                                />
                            </label>
                            <label className="block">
                                <span className={labelClass}>생년월일 6자리</span>
                                <input
                                    inputMode="numeric"
                                    value={birth}
                                    onChange={(e) => setBirth(digits(e.target.value, 6))}
                                    placeholder="YYMMDD"
                                    className={`mt-3 ${inputClass}`}
                                />
                            </label>
                        </div>

                        <label className="mt-7 flex w-fit cursor-pointer items-center gap-2.5">
                            <input
                                type="checkbox"
                                checked={makeDefault}
                                onChange={(e) => setMakeDefault(e.target.checked)}
                                className="size-5 accent-main-dark"
                            />
                            <span className="text-lg text-ink-700">기본 결제 수단으로 설정</span>
                        </label>

                        <div className="mt-9 flex items-center gap-3">
                            <button type="submit" className="flex h-13 items-center rounded-full bg-main-dark px-7.5 text-xl font-bold text-white">
                                결제 수단 저장
                            </button>
                            <button type="button" onClick={resetForm} className={secondaryButtonClass}>
                                취소
                            </button>
                        </div>
                    </form>

                    <div className="mt-16 h-[1.2px] bg-line-gray" />

                    {/* 결제 내역 (API에 최근 결제 1건만 있음) */}
                    <section className="mt-15">
                        <h2 className={sectionTitleClass}>결제 내역</h2>

                        <table className="mt-9 w-full border-t-[1.5px] border-sub text-left">
                            <thead>
                                <tr className="border-b border-line text-[15px] text-ink-400">
                                    <th className="px-4 py-4 font-normal">결제일</th>
                                    <th className="px-4 py-4 font-normal">상품</th>
                                    <th className="px-4 py-4 font-normal">결제 수단</th>
                                    <th className="px-4 py-4 font-normal">금액</th>
                                    <th className="px-4 py-4 font-normal">상태</th>
                                </tr>
                            </thead>
                            <tbody>
                                {latestPayment ? (
                                    <tr className="border-b border-line text-lg text-ink-900">
                                        <td className="px-4 py-4">{toDate(latestPayment.paidAt)}</td>
                                        <td className="px-4 py-4">Premium 월간 구독</td>
                                        <td className="px-4 py-4 text-ink-400">{latestPayment.method ? METHOD_LABEL[latestPayment.method] : "-"}</td>
                                        <td className="px-4 py-4 font-bold">{toWon(latestPayment.amount)}</td>
                                        <td className="px-4 py-4">
                                            <span className={`px-2 py-0.5 text-[15px] font-semibold ${latestPayment.status === "PAID" ? "bg-[#DDF9F4] text-sub-700" : "bg-danger-bg text-danger"}`}>
                                                {latestPayment.status === "PAID" ? "결제 완료" : "결제 실패"}
                                            </span>
                                        </td>
                                    </tr>
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-10 text-center text-lg text-ink-400">결제 내역이 없어요.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </section>
                </div>
            </div>
        </main>
    );
}
