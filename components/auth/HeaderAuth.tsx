"use client"

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Crown, LogOut, UserRound } from "lucide-react";
import { logoutApi } from "@/api/auth/auth.api";
import { toLoginHref } from "@/lib/loginRedirect";
import useAuthStore from "@/stores/useAuthStore";
import type { User } from "@/types/user";
import { getMySubscription, isPremium } from "../../app/(protected)/subscription/_lib/subscription";
import NotificationBell from "./NotificationBell";

type HeaderAuthProps = {
    variant: "dark" | "white";
};

// 로그인 후 아바타. 클릭하면 마이페이지, 올리면 마이페이지·로그아웃 메뉴가 아바타 쪽에서 차분하게 나타난다.
function ProfileMenu({ user, variant }: { user: User; variant: "dark" | "white" }) {
    const router = useRouter();
    const setUser = useAuthStore((state) => state.setUser);
    const setIsAuthenticated = useAuthStore((state) => state.setIsAuthenticated);
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const avatarRef = useRef<HTMLAnchorElement>(null);
    const itemRefs = useRef<(HTMLElement | null)[]>([]);
    // 구독 여부 (null = 확인 중, true = 구독 중, false = 구독 안 함)
    const [premium, setPremium] = useState<boolean | null>(null);

    useEffect(() => {
        let cancelled = false;
        getMySubscription()
            .then(({ subscription }) => {
                if (!cancelled) setPremium(isPremium(subscription));
            })
            .catch(() => {
                if (!cancelled) setPremium(false); // 실패하면 구독 안내를 보여 주는 쪽이 안전
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // 프로필 사진이 있으면 사진, 없으면 닉네임 첫 글자
    const initial = user.user_nickname?.trim().charAt(0) ?? "";
    // 기본값("/users/default.jpg")처럼 S3 주소가 아니면 사진이 없는 것으로 보고 첫 글자 표시
    const profileImage = user.user_profile?.startsWith("http") ? user.user_profile : null;
    const avatarClass = variant === "dark"
        ? "bg-[#5EF0DC] text-[#050B17]"
        : "bg-[#1F3A5F] text-white";

    const handleLogout = async () => {
        setOpen(false);
        try {
            await logoutApi(); // 쿠키(토큰) 정리. 실패해도 화면은 로그아웃 상태로 만든다
        } catch {}
        setUser(null);
        setIsAuthenticated(false);
        router.replace("/");
    };

    // 아바타에서 ↓/↑ 로 열고, 메뉴 안에서는 ↑/↓/Home/End 로 움직이고, Esc 로 닫는다
    const focusItem = (index: number) => {
        const items = itemRefs.current.filter(Boolean) as HTMLElement[];
        items[(index + items.length) % items.length]?.focus();
    };
    const handleKeyDown = (e: React.KeyboardEvent) => {
        const items = itemRefs.current.filter(Boolean) as HTMLElement[];
        const current = items.indexOf(document.activeElement as HTMLElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            const next = current === -1 ? (e.key === "ArrowDown" ? 0 : -1) : current + (e.key === "ArrowDown" ? 1 : -1);
            // 메뉴가 막 열린 직후엔 아직 보이지 않아 포커스가 안 가므로 한 프레임 뒤에 옮긴다
            requestAnimationFrame(() => focusItem(next));
        } else if (e.key === "Home" && current !== -1) {
            e.preventDefault();
            focusItem(0);
        } else if (e.key === "End" && current !== -1) {
            e.preventDefault();
            focusItem(-1);
        } else if (e.key === "Escape" && open) {
            e.preventDefault();
            setOpen(false);
            avatarRef.current?.focus();
        }
    };

    return (
        <div
            ref={wrapperRef}
            className="relative"
            onPointerEnter={() => setOpen(true)}
            onPointerLeave={() => setOpen(false)}
            onBlur={(e) => {
                if (!wrapperRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
            }}
            onKeyDown={handleKeyDown}
        >
            <Link
                ref={avatarRef}
                href="/my-page"
                aria-label="마이페이지"
                aria-haspopup="menu"
                aria-expanded={open}
                className={`flex size-10 items-center justify-center overflow-hidden rounded-full font-bold transition-[box-shadow] duration-300 motion-reduce:transition-none ${avatarClass} ${
                    open ? "ring-2 ring-sub" : ""
                }`}
            >
                {profileImage ? (
                    <img src={profileImage} alt="" className="size-full object-cover" />
                ) : (
                    initial
                )}
            </Link>

            {/* 아바타와 메뉴 사이 틈(pt-3)도 이 영역 안이라, 포인터가 틈을 지나도 메뉴가 닫히지 않는다 */}
            <div
                className={`absolute right-0 top-full w-58 pt-3 transition-[visibility] duration-0 ${
                    open ? "visible delay-0" : "invisible delay-[120ms]"
                }`}
            >
                <div
                    role="menu"
                    aria-label="계정 메뉴"
                    className={`relative origin-[calc(100%-20px)_-32px] rounded-2xl bg-white p-1.5 text-[#3D4A5C] ring-1 ring-line shadow-[0_22px_44px_-18px_rgba(0,0,0,0.3),0_4px_12px_-6px_rgba(0,0,0,0.14)] transition-[opacity,scale] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${
                        open
                            ? "scale-100 opacity-100 duration-[180ms]"
                            : "scale-[0.97] opacity-0 duration-[120ms]"
                    }`}
                >
                    <span
                        aria-hidden="true"
                        className="absolute -top-[5px] right-[15px] size-2.5 rotate-45 rounded-[2px] border-l border-t border-line bg-white"
                    />
                    <div className="relative flex flex-col gap-0.5 px-2.5 pb-2.5 pt-2">
                        <b className="truncate text-sm font-bold text-ink-900">{user.user_nickname}</b>
                        <span className="truncate text-xs text-ink-500">{user.user_email}</span>
                    </div>
                    <Link
                        ref={(el) => {
                            itemRefs.current[0] = el;
                        }}
                        href="/my-page"
                        role="menuitem"
                        tabIndex={open ? 0 : -1}
                        onClick={() => setOpen(false)}
                        className="relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] font-medium text-ink-900 outline-none hover:bg-surface focus-visible:bg-surface"
                    >
                        <UserRound className="size-[18px] shrink-0 text-ink-500" strokeWidth={1.6} aria-hidden="true" />
                        마이페이지
                    </Link>
                    {premium === false && (
                        <Link
                            ref={(el) => {
                                itemRefs.current[1] = el;
                            }}
                            href="/subscription"
                            role="menuitem"
                            tabIndex={open ? 0 : -1}
                            onClick={() => setOpen(false)}
                            className="relative flex h-[36px] w-full items-center gap-[10px] rounded-[10px] px-[10px] text-[13.5px] font-medium text-[#0b7468] outline-none hover:bg-[#eaf8f6] focus-visible:bg-[#eaf8f6]"
                        >
                            <Crown className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                            구독하기
                        </Link>
                    )}
                    <div
                        role="separator"
                        className="relative mx-1 my-1.5 h-px bg-line"
                    />
                    <button
                        ref={(el) => {
                            itemRefs.current[2] = el;
                        }}
                        type="button"
                        role="menuitem"
                        tabIndex={open ? 0 : -1}
                        onClick={handleLogout}
                        className="relative flex h-9 w-full items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13.5px] font-medium text-danger outline-none hover:bg-danger-bg focus-visible:bg-danger-bg"
                    >
                        <LogOut className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        로그아웃
                    </button>
                </div>
            </div>
        </div>
    );
}

// 헤더 오른쪽 영역: 로그인 상태면 알림 종 + 프로필 아바타(올리면 메뉴), 아니면 로그인/회원가입 버튼
export default function HeaderAuth({ variant }: HeaderAuthProps) {
    const user = useAuthStore((state) => state.user);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const router = useRouter();
    const pathname = usePathname();

    // 서버 렌더링 결과와 맞추기 위해, 마운트 이후에만 로그인 상태를 반영
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    // 마운트 전에는 로그인 여부를 아직 모르니, 로그인 버튼을 먼저 그리지 않고 자리만 비워 둔다 (새로고침 때 깜빡임 방지)
    if (!mounted) {
        return <div aria-hidden="true" className="h-12" />;
    }

    if (isAuthenticated && user) {
        return (
            <div className="flex items-center gap-5">
                <NotificationBell variant={variant} />
                <ProfileMenu user={user} variant={variant} />
            </div>
        );
    }

    // 로그인하고 나면 지금 보던 페이지로 돌아오도록 주소를 함께 보낸다.
    // href 는 서버·새 탭에서도 맞게 경로만 쓰고, 그냥 누르면 쿼리까지 포함한 전체 주소로 보낸다.
    const loginHref = toLoginHref(pathname);
    const handleLoginClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        router.push(toLoginHref());
    };

    if (variant === "dark") {
        return (
            <div className="flex gap-[20px] font-bold">
                <Link
                    href={"/join"}
                    className="bg-white border-1 border-[#5EF0DC] rounded-[50px] px-5 py-3"
                >회원가입</Link>
                <Link
                    href={loginHref}
                    onClick={handleLoginClick}
                    className="bg-[#5EF0DC] border-1 border-[#fff] rounded-[50px] px-5 py-3 shadow-[5px_3px_20px_1px_rgba(94,240,220,0.3)]"
                >로그인</Link>
            </div>
        );
    }

    return (
        <div className="flex gap-[20px] font-bold">
            <Link
                href={loginHref}
                onClick={handleLoginClick}
                className="bg-white text-[#3D4A5C] border border-[#E3E8EF] rounded-[50px] px-5 py-3 transition-colors hover:bg-[#1F3A5F] hover:text-white hover:border-[#1F3A5F]"
            >로그인</Link>
            <Link
                href={"/analysis"}
                className="bg-[#1F3A5F] text-white border border-[#1F3A5F] rounded-[50px] px-5 py-3 transition-colors hover:bg-white hover:text-[#1F3A5F]"
            >무료로 시작하기</Link>
        </div>
    );
}
