"use client";

import { AdminApiError, adminLoginApi, getAdminMeApi } from "@/api/admin/admin.api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { SubmitEvent, useEffect, useState } from "react";

const inputClass =
    "h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3.5 text-sm outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]";

// 관리자 로그인 폼
export default function AdminLoginForm() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [loginId, setLoginId] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    // 이미 로그인한 관리자면 바로 관리자 화면으로
    const { isSuccess: alreadyLoggedIn } = useQuery({
        queryKey: ["admin", "me"],
        queryFn: getAdminMeApi,
        retry: false,
    });
    useEffect(() => {
        if (alreadyLoggedIn) router.replace("/admin/posts");
    }, [alreadyLoggedIn, router]);

    const loginMutation = useMutation({
        mutationFn: adminLoginApi,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["admin"] });
            router.replace("/admin/posts");
        },
        onError: (error) => {
            setErrorMessage(
                error instanceof AdminApiError ? error.message : "로그인 중 오류가 발생했습니다."
            );
        },
    });

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!loginId.trim() || !password) {
            setErrorMessage("아이디와 비밀번호를 입력하세요.");
            return;
        }
        setErrorMessage("");
        loginMutation.mutate({ admin_login_id: loginId.trim(), admin_password: password });
    };

    return (
        <div className="flex min-h-full items-center justify-center px-4 py-20">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-[420px] rounded-2xl border border-[#E5E7EB] bg-white px-10 py-9"
            >
                <div className="mb-8 flex flex-col items-center gap-2">
                    <h1 className="text-[28px] font-bold">StartFit</h1>
                    <span className="rounded-full bg-[#1F2937] px-3 py-1 text-xs font-bold text-white">관리자</span>
                </div>

                <label className="mb-2 block text-sm font-bold" htmlFor="admin-login-id">아이디</label>
                <input
                    id="admin-login-id"
                    className={inputClass}
                    placeholder="관리자 아이디를 입력하세요"
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                />

                <label className="mb-2 mt-5 block text-sm font-bold" htmlFor="admin-password">비밀번호</label>
                <input
                    id="admin-password"
                    type="password"
                    className={inputClass}
                    placeholder="비밀번호를 입력하세요"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                {errorMessage && <p className="mt-3 text-sm text-[#E5484D]">{errorMessage}</p>}

                <button
                    type="submit"
                    disabled={loginMutation.isPending}
                    className="mt-6 h-12 w-full rounded-lg bg-[#3B82F6] text-[15px] font-bold text-white disabled:opacity-60"
                >
                    {loginMutation.isPending ? "로그인 중..." : "로그인"}
                </button>

                <p className="mt-5 text-center text-[13px] text-[#9CA3AF]">관리자 계정은 별도로 발급됩니다</p>
            </form>
        </div>
    );
}
