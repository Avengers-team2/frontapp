import { ReactNode } from "react";
import MyPageProfile from "./MyPageProfile";
import MyPageSideNav from "./MyPageSideNav";

interface MyPageShellProps {
    children: ReactNode;
    activeHref?: string; // 왼쪽 메뉴에서 선택으로 표시할 주소 (예: 문의 작성 화면 → 문의하기)
}

// 마이페이지 공통 틀 (제목 / 프로필 / 왼쪽 메뉴 + 오른쪽 내용)
export default function MyPageShell({children, activeHref}: MyPageShellProps) {
    return (
        <main className="mx-auto w-[90%] max-w-[1440px] pb-30 pt-43">
            <section className="border-b border-ink-900 pb-27.5">
                <h1 className="mt-3 text-5xl font-bold leading-[1.3] text-ink-900">마이페이지</h1>
            </section>

            <MyPageProfile />

            <div className="mt-15 h-px bg-line-gray" />

            <div className="mt-13 flex">
                {/* 메뉴는 제자리에 고정 (스크롤해도 따라 내려오지 않음) */}
                <aside className="w-91.5 shrink-0 pl-6.25 pt-12">
                    <MyPageSideNav activeHref={activeHref} />
                </aside>
                <div className="min-w-0 flex-1">
                    {children}
                </div>
            </div>
        </main>
    );
}
