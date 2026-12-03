"use client"

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface MenuItem {
    label: string;
    href: string;
}

interface MenuGroup {
    label: string;
    children: MenuItem[];
}

// 마이페이지 왼쪽 메뉴 (children 이 있으면 화살표로 펼치는 묶음)
const MENUS: (MenuItem | MenuGroup)[] = [
    { label: "내 정보", href: "/my-page" },
    { label: "상권 분석", href: "/my-page/analyses" },
    { label: "기획서 검토", href: "/my-page/reports" },
    { label: "관심 지원사업", href: "/my-page/bookmarks" },
    {
        label: "게시글",
        children: [
            { label: "내가 쓴 글", href: "/my-page/posts" },
            { label: "관심 게시글", href: "/my-page/post-bookmarks" },
        ],
    },
    {
        label: "회원정보",
        children: [
            { label: "회원정보 수정", href: "/my-page/edit" },
            { label: "문의하기", href: "/my-page/inquiry" },
            { label: "결제정보", href: "/my-page/payment" },
        ],
    },
];

const isGroup = (menu: MenuItem | MenuGroup): menu is MenuGroup => "children" in menu;

const linkClass = (isActive: boolean) =>
    `border-l-[3px] transition-colors ${isActive ? "border-ink-900 font-bold text-ink-900" : "border-transparent text-ink-400 hover:text-ink-900"}`;

interface MyPageSideNavProps {
    activeHref?: string; // 선택할 메뉴를 직접 정할 때 (회원정보 수정 화면: 스크롤 위치 기준). 없으면 현재 주소 기준
}

// 선택: 왼쪽 세로 막대 + 굵은 검정 / 나머지: 회색
export default function MyPageSideNav({activeHref}: MyPageSideNavProps) {
    const pathname = usePathname();
    const currentHref = (activeHref ?? pathname).split("#")[0]; // 회원정보 수정 화면의 #password 위치도 회원정보 수정으로 표시

    return (
        <nav className="flex flex-col items-start gap-5">
            {MENUS.map((menu) =>
                isGroup(menu) ? (
                    <MenuGroupItem key={menu.label} group={menu} currentHref={currentHref} />
                ) : (
                    <Link key={menu.label} href={menu.href} className={`pl-3 text-lg ${linkClass(menu.href === currentHref)}`}>
                        {menu.label}
                    </Link>
                )
            )}
        </nav>
    );
}

// 화살표를 누르면 아래에 하위 메뉴가 펼쳐지는 묶음 (하위 메뉴 화면에 있으면 열린 채로 시작)
function MenuGroupItem({group, currentHref}: {group: MenuGroup; currentHref: string}) {
    const hasActive = group.children.some((child) => child.href === currentHref);
    const [isOpen, setIsOpen] = useState(hasActive);

    useEffect(() => {
        if (hasActive) setIsOpen(true);
    }, [hasActive]);

    return (
        <div>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                className="flex items-center gap-1.5 border-l-[3px] border-transparent pl-3 text-lg text-ink-400 transition-colors hover:text-ink-900"
            >
                {group.label}
                <ChevronDown size={18} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
                <div className="mt-4 flex flex-col items-start gap-2.5 pl-3">
                    {group.children.map((child) => (
                        <Link key={child.label} href={child.href} className={`pl-2 text-base ${linkClass(child.href === currentHref)}`}>
                            {child.label}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
