"use client"

import { useEffect, useRef, useState } from "react";

// 요소가 화면에 들어왔는지 감지 (한 번 들어오면 계속 true)
// 이 이벤트를 보내면 화면에 들어오지 않은 것도 모두 보이게 한다 (결과를 인쇄할 때)
export const REVEAL_ALL_EVENT = "reveal-all";

export function useInView<T extends HTMLElement>(threshold = 0.05) {
    const ref = useRef<T>(null);
    const [inView, setInView] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setInView(true);
                    io.disconnect();
                }
            },
            { threshold, rootMargin: "0px 0px -8% 0px" }
        );
        io.observe(el);
        const showAll = () => {
            setInView(true);
            io.disconnect();
        };
        window.addEventListener(REVEAL_ALL_EVENT, showAll);
        return () => {
            window.removeEventListener(REVEAL_ALL_EVENT, showAll);
            io.disconnect();
        };
    }, [threshold]);

    return { ref, inView };
}

type Props = {
    children: React.ReactNode;
    delay?: number;     // 시작 지연 (ms)
    className?: string;
    as?: "div" | "li";
};

// 화면에 들어오면 아래에서 천천히 떠오름
export default function Reveal({ children, delay = 0, className = "", as = "div" }: Props) {
    const { ref, inView } = useInView<HTMLElement>();
    const Tag = as as "div";

    return (
        <Tag
            ref={ref as React.RefObject<HTMLDivElement>}
            className={`transition-all duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-[24px]"
            } ${className}`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            {children}
        </Tag>
    );
}