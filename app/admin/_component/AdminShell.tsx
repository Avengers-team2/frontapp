"use client";

import { AdminApiError, adminLogoutApi, getAdminMeApi } from "@/api/admin/admin.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect } from "react";

const MENUS = [
    { href: "/admin/posts", label: "글 관리" },
    { href: "/admin/sanctions", label: "제재 회원" },
    { href: "/admin/inquiries", label: "문의 관리" },
    { href: "/admin/payments", label: "결제 관리" },
    { href: "/admin/notices", label: "공지 관리" },
    { href: "/admin/logs", label: "작업 기록" },
];

// 관리자 공통 틀: 로그인 확인 + 왼쪽 메뉴 + 로그아웃
export default function AdminShell({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const queryClient = useQueryClient();

    const { data, isPending, isError, error } = useQuery({
        queryKey: ["admin", "me"],
        queryFn: getAdminMeApi,
        retry: false,
    });

    // 관리자 토큰이 없거나 만료됐으면 로그인 화면으로
    useEffect(() => {
        if (isError && error instanceof AdminApiError && error.status === 401) {
            router.replace("/admin/login");
        }
    }, [isError, error, router]);

    const logoutMutation = useMutation({
        mutationFn: adminLogoutApi,
        onSettled: () => {
            queryClient.removeQueries({ queryKey: ["admin"] });
            router.replace("/admin/login");
        },
    });

    if (isPending || (isError && error instanceof AdminApiError && error.status === 401)) {
        return <div className="flex min-h-full items-center justify-center text-sm text-[#6B7280]">확인 중...</div>;
    }

    if (isError) {
        return (
            <div className="flex min-h-full items-center justify-center text-sm text-[#E5484D]">
                관리자 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
            </div>
        );
    }

    const adminName = data?.data?.admin_name ?? "관리자";

    return (
        <div className="flex min-h-full">
            <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-[#1F2937] px-4 py-7 text-white">
                <Link href="/admin/posts" className="px-3">
                    <p className="text-[22px] font-bold">StartFit</p>
                    <p className="mt-1 text-[13px] text-[#9CA3AF]">관리자</p>
                </Link>
                <div className="mt-6 mb-5 h-px bg-[#374151]" />

                <nav className="flex flex-col gap-2">
                    {MENUS.map((menu) => {
                        const active = pathname === menu.href || pathname.startsWith(menu.href + "/");
                        return (
                            <Link
                                key={menu.href}
                                href={menu.href}
                                className={`rounded-lg px-5 py-3 text-[15px] ${
                                    active ? "bg-[#3B82F6] font-bold text-white" : "text-[#D1D5DB] hover:bg-white/5"
                                }`}
                            >
                                {menu.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="mt-auto border-t border-[#374151] px-3 pt-5">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#E5E7EB]">{adminName}님</span>
                        <button
                            type="button"
                            onClick={() => logoutMutation.mutate()}
                            disabled={logoutMutation.isPending}
                            className="text-[13px] text-[#9CA3AF] hover:text-white"
                        >
                            로그아웃
                        </button>
                    </div>
                </div>
            </aside>

            <main className="min-w-0 flex-1 px-12 py-12">{children}</main>
        </div>
    );
}
