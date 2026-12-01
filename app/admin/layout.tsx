import { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
    title: "StartFit 관리자",
};

// 관리자 영역 전체 틀
// 루트 레이아웃의 회원용 헤더·푸터를 건드리지 않고, 화면 전체를 덮는 고정 영역으로 따로 보여준다.
// data-lenis-prevent: 회원 사이트의 부드러운 스크롤(Lenis) 대신 이 영역 안에서 기본 스크롤을 쓴다.
export default function AdminLayout({ children }: { children: ReactNode }) {
    return (
        <div data-lenis-prevent className="fixed inset-0 z-9999 overflow-y-auto bg-[#F5F6F8] text-[#111827]">
            {children}
        </div>
    );
}
