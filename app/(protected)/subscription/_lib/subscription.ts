// 구독 · 결제 API (백엔드 /subscriptions, /payments)
// 로그인은 쿠키 방식이라 fetch 에 credentials: "include" 를 씁니다.

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
export const PREMIUM_PRICE = 4990;

export type SubscriptionStatus = "ACTIVE" | "CANCELED" | "EXPIRED";
export type PaymentMethod = "CARD" | "KAKAOPAY" | "NAVERPAY" | "TOSSPAY";
export type PaymentStatus = "READY" | "PAID" | "FAILED" | "CANCELED";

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
    isActive: boolean; // 서버가 계산한 "지금 이용 가능 여부"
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

// ---------- 응답 변환 (백엔드는 snake_case 로 줍니다) ----------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

function toSubscription(o: Raw | null | undefined): Subscription | null {
    if (!o) return null;
    return {
        id: o.subscription_id,
        status: o.subscription_status,
        periodStart: o.subscription_current_period_start ?? null,
        periodEnd: o.subscription_current_period_end ?? null,
        cancelAtPeriodEnd: !!o.subscription_cancel_at_period_end,
        isActive: !!o.is_active,
    };
}

// 서버는 "FAKE_CARD" 같은 값을 줄 수 있어요. 화면이 아는 값이 아니면 카드로 보여 줍니다.
function toMethod(v: unknown): PaymentMethod | null {
    if (v === null || v === undefined || v === "") return null;
    return typeof v === "string" && v in METHOD_LABEL ? (v as PaymentMethod) : "CARD";
}

function toPayment(o: Raw | null | undefined): Payment | null {
    if (!o) return null;
    return {
        id: o.payment_id,
        orderId: o.payment_order_id,
        amount: Number(o.payment_amount),
        method: toMethod(o.payment_method),
        status: o.payment_status,
        paidAt: o.payment_paid_at,
    };
}

// ---------- 공통 요청 ----------

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, {
        credentials: "include",
        ...init,
        headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || body?.success === false) {
        // FastAPI HTTPException은 안내 문구를 detail 로 보내요
        const detail = typeof body?.detail === "string" ? body.detail : undefined;
        throw new SubscriptionError(res.status, body?.message ?? detail ?? "요청을 처리하지 못했어요.");
    }
    return body?.data as T;
}

// ---------- API ----------

/** 내 구독 상태와 최근 결제 내역 */
export async function getMySubscription(): Promise<MySubscription> {
    let subscription: Subscription | null;
    try {
        subscription = toSubscription(await request<Raw | null>("/subscriptions/me"));
    } catch (e) {
        if (e instanceof SubscriptionError && e.status === 404) return { subscription: null, latestPayment: null };
        throw e;
    }
    if (!subscription) return { subscription: null, latestPayment: null };

    // 결제 내역을 못 불러와도 구독 정보는 돌려줍니다
    let latestPayment: Payment | null = null;
    try {
        const list = (await request<Raw[] | null>("/payments/me")) ?? [];
        latestPayment =
            list
                .map(toPayment)
                .filter((p): p is Payment => p !== null)
                .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())[0] ?? null;
    } catch {
        latestPayment = null;
    }
    return { subscription, latestPayment };
}

/** 구독 결제 요청 (서버는 결제 수단을 받지 않아요. 화면의 수단 선택은 보여 주기용입니다) */
export async function subscribe(method: PaymentMethod): Promise<MySubscription> {
    void method;
    await request<Raw>("/subscriptions", { method: "POST" });
    return getMySubscription();
}

/** 구독 해지 인증번호 메일 보내기 (소셜 로그인 회원용, 5분 유효) */
export async function sendCancelCode(): Promise<void> {
    await request<null>("/subscriptions/me/cancel/code", { method: "POST" });
}

/** 본인 확인 후 구독 해지 신청 (일반 회원은 password, 소셜 회원은 메일로 받은 code / 이용 종료일까지는 계속 사용) */
export async function cancelSubscription(body: { password?: string; code?: string }): Promise<Subscription | null> {
    return toSubscription(await request<Raw>("/subscriptions/me/cancel", { method: "POST", body: JSON.stringify(body) }));
}

// ---------- 화면용 도우미 ----------

/** 지금 Premium을 쓸 수 있는지 */
export function isPremium(sub: Subscription | null): boolean {
    if (!sub) return false;
    if (typeof sub.isActive === "boolean") return sub.isActive; // 서버 값 우선
    if (sub.status !== "ACTIVE" || !sub.periodEnd) return false;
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