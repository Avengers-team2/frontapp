// 구독 · 결제 API
// 백엔드 API가 완성되기 전까지 USE_MOCK = true 로 두면 브라우저 안에서 모의로 동작해요.

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
const PREFIX = "/subscriptions";
export const USE_MOCK = true;
export const PREMIUM_PRICE = 4990;

export type SubscriptionStatus = "ACTIVE" | "CANCELED" | "EXPIRED";
export type PaymentMethod = "CARD" | "KAKAOPAY" | "NAVERPAY" | "TOSSPAY";
export type PaymentStatus = "PAID" | "FAILED";

export const METHOD_LABEL: Record<PaymentMethod, string> = {
    CARD: "신용 · 체크카드",
    KAKAOPAY: "카카오페이",
    NAVERPAY: "네이버페이",
    TOSSPAY: "토스페이",
};

export interface Subscription {
    id: number;
    status: SubscriptionStatus;
    periodStart: string | null;
    periodEnd: string | null;
    cancelAtPeriodEnd: boolean;
}

export interface Payment {
    id: number;
    orderId: string;
    amount: number;
    method: PaymentMethod | null;
    status: PaymentStatus;
    paidAt: string;
}

export interface MySubscription {
    subscription: Subscription | null;
    latestPayment: Payment | null;
}

export class SubscriptionError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

// ---------- 응답 변환 (camelCase · snake_case 모두 대응) ----------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;
const pick = (o: Raw, ...keys: string[]) => keys.map((k) => o?.[k]).find((v) => v !== undefined);

function toSubscription(o: Raw | null | undefined): Subscription | null {
    if (!o) return null;
    return {
        id: pick(o, "subscriptionId", "subscription_id", "id"),
        status: pick(o, "subscriptionStatus", "subscription_status", "status"),
        periodStart: pick(o, "subscriptionCurrentPeriodStart", "subscription_current_period_start", "periodStart") ?? null,
        periodEnd: pick(o, "subscriptionCurrentPeriodEnd", "subscription_current_period_end", "periodEnd") ?? null,
        cancelAtPeriodEnd: !!pick(o, "subscriptionCancelAtPeriodEnd", "subscription_cancel_at_period_end", "cancelAtPeriodEnd"),
    };
}

function toPayment(o: Raw | null | undefined): Payment | null {
    if (!o) return null;
    return {
        id: pick(o, "paymentId", "payment_id", "id"),
        orderId: pick(o, "paymentOrderId", "payment_order_id", "orderId"),
        amount: Number(pick(o, "paymentAmount", "payment_amount", "amount")),
        method: pick(o, "paymentMethod", "payment_method", "method") ?? null,
        status: pick(o, "paymentStatus", "payment_status", "status"),
        paidAt: pick(o, "paymentPaidAt", "payment_paid_at", "paidAt"),
    };
}

// ---------- 공통 요청 ----------

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${API_URL}${PREFIX}${path}`, {
        credentials: "include",
        ...init,
        headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || body?.success === false) {
        throw new SubscriptionError(res.status, body?.message ?? "요청을 처리하지 못했어요.");
    }
    return body?.data as T;
}

// ---------- 모의 저장소 (USE_MOCK 전용) ----------

const MOCK_KEY = "startfit_mock_subscription";

function readMock(): MySubscription {
    try {
        const saved = localStorage.getItem(MOCK_KEY);
        if (saved) return JSON.parse(saved);
    } catch {}
    return { subscription: null, latestPayment: null };
}

function writeMock(data: MySubscription) {
    try {
        localStorage.setItem(MOCK_KEY, JSON.stringify(data));
    } catch {}
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- API ----------

/** 내 구독 상태와 최근 결제 내역 */
export async function getMySubscription(): Promise<MySubscription> {
    if (USE_MOCK) {
        await wait(200);
        return readMock();
    }
    try {
        const data = await request<Raw>("/me");
        return {
            subscription: toSubscription(data?.subscription ?? data),
            latestPayment: toPayment(data?.latestPayment ?? data?.latest_payment),
        };
    } catch (e) {
        if (e instanceof SubscriptionError && e.status === 404) {
            return { subscription: null, latestPayment: null };
        }
        throw e;
    }
}

/** 구독 결제 요청 */
export async function subscribe(method: PaymentMethod): Promise<MySubscription> {
    if (USE_MOCK) {
        await wait(1200);
        const current = readMock();
        if (isPremium(current.subscription)) {
            throw new SubscriptionError(409, "이미 Premium을 이용하고 있어요.");
        }
        const now = new Date();
        const end = new Date(now);
        end.setMonth(end.getMonth() + 1);
        const result: MySubscription = {
            subscription: {
                id: Date.now(),
                status: "ACTIVE",
                periodStart: now.toISOString(),
                periodEnd: end.toISOString(),
                cancelAtPeriodEnd: false,
            },
            latestPayment: {
                id: Date.now(),
                orderId: `SF-${now.getTime()}`,
                amount: 4990,
                method,
                status: "PAID",
                paidAt: now.toISOString(),
            },
        };
        writeMock(result);
        return result;
    }
    const data = await request<Raw>("", {
        method: "POST",
        body: JSON.stringify({ paymentMethod: method }),
    });
    return {
        subscription: toSubscription(data?.subscription),
        latestPayment: toPayment(data?.payment ?? data?.latestPayment),
    };
}

/** 구독 해지 신청 (이용 종료일까지는 계속 사용) */
export async function cancelSubscription(): Promise<Subscription | null> {
    if (USE_MOCK) {
        await wait(400);
        const current = readMock();
        if (current.subscription) current.subscription.cancelAtPeriodEnd = true;
        writeMock(current);
        return current.subscription;
    }
    const data = await request<Raw>("/me/cancel", { method: "POST" });
    return toSubscription(data);
}

// ---------- 화면용 도우미 ----------

/** 지금 Premium을 쓸 수 있는지 */
export function isPremium(sub: Subscription | null): boolean {
    if (!sub || sub.status !== "ACTIVE" || !sub.periodEnd) return false;
    return new Date(sub.periodEnd).getTime() > Date.now();
}

/** 2026.12.30 형식 */
export function formatDate(iso: string | null | undefined): string {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

/** ₩ 4,990 형식 */
export function formatWon(amount: number | null | undefined): string {
    if (amount == null || Number.isNaN(amount)) return "-";
    return `₩ ${amount.toLocaleString("ko-KR")}`;
}