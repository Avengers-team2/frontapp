"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { usePathname } from "next/navigation";
import { Suspense, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

// 페이지 이동 시 Lenis 목표 위치도 맨 위로 (이전 페이지 위치를 이어받지 않게)
function ScrollReset() {
  const lenis = useLenis();
  const pathname = usePathname();
  const prevPathname = useRef(pathname);

  useLayoutEffect(() => {
    if (prevPathname.current === pathname) return;
    prevPathname.current = pathname;

    // 앵커(#...) 이동은 존중
    if (window.location.hash) return;

    const reset = () => {
      lenis?.scrollTo(0, { immediate: true, force: true });
      lenis?.resize();
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    reset();
    // 남은 관성으로 다시 내려가지 않도록 한 번 더 실행
    const raf = requestAnimationFrame(reset);
    return () => cancelAnimationFrame(raf);
  }, [pathname, lenis]);

  return null;
}

export default function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis root options={{ lerp: 0.1, duration: 1.2, smoothWheel: true }}>
      <Suspense fallback={null}>
        <ScrollReset />
      </Suspense>
      {children}
    </ReactLenis>
  );
}
