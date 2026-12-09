"use client"

import { useEffect, useState, useSyncExternalStore } from "react";

export const FILL_DURATION = 1200; // 링이 차오르는 시간
export const FILL_DELAY = 200;     // 위젯이 떠오른 뒤 링이 시작되기까지

// 네 갈래 별 모양
export function Star({ size, color }: { size: number; color: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" fill={color} />
        </svg>
    );
}

// 모션 줄이기 설정 여부
export function usePrefersReducedMotion() {
    return useSyncExternalStore(
        (cb) => {
            const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
            mq.addEventListener("change", cb);
            return () => mq.removeEventListener("change", cb);
        },
        () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        () => false
    );
}

type CountUpOptions = {
    duration?: number;
    delay?: number;
    instant?: boolean; // true 면 애니메이션 없이 바로 최종 값
};

// enabled 가 되면 0 → target 으로 올라감 (ease-out cubic). done 은 다 올라간 뒤 true
export function useCountUp(target: number, enabled: boolean, opts: CountUpOptions = {}) {
    const { duration = FILL_DURATION, delay = FILL_DELAY, instant = false } = opts;
    const [value, setValue] = useState(0);
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (!enabled || instant) return;
        let raf = 0;

        const timer = setTimeout(() => {
            const start = performance.now();
            const tick = (now: number) => {
                const t = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - t, 3);
                setValue(target * eased);
                if (t < 1) raf = requestAnimationFrame(tick);
                else setDone(true);
            };
            raf = requestAnimationFrame(tick);
        }, delay);

        return () => {
            clearTimeout(timer);
            cancelAnimationFrame(raf);
        };
    }, [enabled, instant, target, duration, delay]);

    if (instant) return { value: enabled ? target : 0, done: false };
    return { value, done };
}
