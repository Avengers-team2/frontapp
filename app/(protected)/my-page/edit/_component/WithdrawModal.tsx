"use client"

import { logoutApi } from "@/api/auth/auth.api";
import useAuthStore from "@/stores/useAuthStore";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getMySavedAnalysesApi, MY_SAVED_ANALYSES_QUERY_KEY } from "../../_lib/myAnalysis.api";
import { getMySupportBookmarksApi, MY_SUPPORT_BOOKMARKS_QUERY_KEY } from "../../_lib/myBookmark.api";
import { sendWithdrawCodeApi, withdrawApi, withdrawWithCodeApi } from "../_lib/profile.api";

interface WithdrawModalProps {
    onClose: () => void;
}

// 회원 탈퇴 팝업 (비밀번호 확인 + 안내 확인 체크해야 탈퇴하기 활성화)
// 소셜 로그인 회원은 비밀번호가 없어서 비밀번호 대신 이메일 인증번호 입력칸을 보여 줌
export default function WithdrawModal({onClose}: WithdrawModalProps) {
    const [password, setPassword] = useState("");
    const [agreed, setAgreed] = useState(false);
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const setUser = useAuthStore((state) => state.setUser);
    const setIsAuthenticated = useAuthStore((state) => state.setIsAuthenticated);
    const isSocialUser = !!user?.user_provider && user.user_provider !== "LOCAL";

    // 소셜 회원 이메일 인증: [인증번호 받기] → 메일로 온 6자리 입력 → 탈퇴 (백엔드에서 번호 확인)
    const [code, setCode] = useState("");
    const [codeRequested, setCodeRequested] = useState(false);
    const sendCodeMutation = useMutation({
        mutationFn: sendWithdrawCodeApi,
        onSuccess: () => {
            setCodeRequested(true);
            setCode("");
        },
        onError: (error) => window.alert(error.message),
    });

    // 저장한 분석 개수 (GET /analyses/saved, 개수 제한 없이 전부 옴)
    const { data: myAnalyses } = useQuery({
        queryKey: [MY_SAVED_ANALYSES_QUERY_KEY],
        queryFn: getMySavedAnalysesApi,
    });
    const analysisCount = myAnalyses?.data?.length ?? 0;

    // 관심 지원사업 개수 (GET /bookmarks/support/me)
    const { data: myBookmarks } = useQuery({
        queryKey: [MY_SUPPORT_BOOKMARKS_QUERY_KEY, ""],
        queryFn: () => getMySupportBookmarksApi(""),
        staleTime: 0, // 들어올 때마다 새로 불러오기
    });
    const bookmarkCount = myBookmarks?.data?.length ?? 0;

    // 탈퇴 (DELETE /users/{user_id}) → 로그아웃 처리 후 메인으로
    // TODO: 백엔드가 비밀번호를 확인하지 않음 → 확인 기능이 생기면 password도 같이 보내기
    const withdrawMutation = useMutation({
        mutationFn: () => (isSocialUser ? withdrawWithCodeApi(code) : withdrawApi(user!.user_id)),
        onSuccess: async () => {
            try {
                await logoutApi(); // 쿠키(토큰) 정리, 실패해도 탈퇴는 끝난 상태라 무시
            } catch {}
            setUser(null);
            setIsAuthenticated(false);
            window.alert("탈퇴가 완료됐어요. 그동안 이용해 주셔서 감사합니다.");
            router.replace("/");
        },
        onError: (error) => window.alert(error.message),
    });

    const isVerified = isSocialUser ? codeRequested && code.length === 6 : password.length > 0;
    const canWithdraw = isVerified && agreed && !withdrawMutation.isPending;

    const removedItems = [
        `저장한 분석 결과 ${analysisCount}건`,
        `관심 지원사업 ${bookmarkCount}건 · 마감 알림`,
        "회원정보 (닉네임 · 사업자 상태)",
    ];

    const handleWithdrawClick = () => {
        if (!user) {
            window.alert("로그인 정보가 없어요. 다시 로그인해 주세요.");
            return;
        }
        withdrawMutation.mutate();
    }

    return (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50" onClick={onClose}>
            {/* data-lenis-prevent: 페이지 부드러운 스크롤(Lenis) 대신 팝업 안에서 마우스 휠로 스크롤 / 스크롤바는 숨김 */}
            <div
                data-lenis-prevent
                className="max-h-[90vh] w-130 overflow-y-auto rounded-[28px] bg-white p-9 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="text-[28px] font-bold leading-[1.4] text-ink-900">사장님 어디가세요?</h2>
                <p className="mt-3 text-[17px] leading-[1.6] text-ink-800">
                    탈퇴하면 아래 정보가 모두 지워지고 되돌릴 수 없어요. 작성한 게시글과 댓글은 ‘탈퇴한 회원’으로 남아요.
                </p>

                <div className="mt-7 h-[1.2px] bg-line-gray" />
                <ul className="flex flex-col gap-3 py-4">
                    {removedItems.map((item) => (
                        <li key={item} className="flex items-center gap-4 text-[17px] leading-[1.6]">
                            <span className="font-semibold text-danger">—</span>
                            <span className="text-ink-900">{item}</span>
                        </li>
                    ))}
                </ul>
                <div className="h-[1.2px] bg-line-gray" />

                {isSocialUser ? (
                    <div className="mt-6">
                        <p className="text-lg font-semibold leading-normal text-ink-900">이메일 인증</p>
                        <div className="mt-3 flex gap-2.5">
                            <input
                                type="text"
                                value={user?.user_email ?? ""}
                                readOnly
                                className="h-13 min-w-0 flex-1 rounded-xl border-[1.2px] border-line-strong bg-surface px-4.75 text-lg text-ink-500 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => sendCodeMutation.mutate()}
                                disabled={sendCodeMutation.isPending}
                                className="flex h-13 shrink-0 items-center rounded-xl bg-main-dark px-5 text-[17px] font-bold text-white disabled:opacity-60"
                            >
                                {sendCodeMutation.isPending ? "보내는 중..." : codeRequested ? "다시 받기" : "인증번호 받기"}
                            </button>
                        </div>
                        {codeRequested && (
                            <>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    placeholder="인증번호 6자리"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                                    className="mt-3 h-13 w-full rounded-xl border-[1.2px] border-line-strong bg-white px-4.75 text-lg text-ink-900 focus:border-sub focus:outline-none"
                                />
                                <p className="mt-2 text-[15px] leading-normal text-ink-400">이메일로 받은 인증번호 6자리를 입력해 주세요. (5분 안에, 메일이 안 보이면 스팸함도 확인해 주세요)</p>
                            </>
                        )}
                    </div>
                ) : (
                    <label className="mt-6 block">
                        <p className="text-lg font-semibold leading-normal text-ink-900">비밀번호 확인</p>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-3 h-13 w-full rounded-xl border-[1.2px] border-line-strong bg-white px-4.75 text-lg text-ink-900 focus:border-sub focus:outline-none"
                        />
                    </label>
                )}

                <label className="mt-5 flex cursor-pointer items-center gap-1">
                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="sr-only" />
                    {agreed ? (
                        <span className="flex h-6.25 w-7.25 items-center justify-center rounded-md bg-main-dark text-[17px] font-bold text-white">✓</span>
                    ) : (
                        <span className="h-6.25 w-7.25 rounded-md border-[1.5px] border-[#C9D2DC] bg-white" />
                    )}
                    <span className="ml-1 text-lg leading-[1.6] text-ink-900">안내 내용을 확인했어요</span>
                </label>

                <div className="mt-9 flex justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                    >
                        취소
                    </button>
                    <button
                        type="button"
                        onClick={handleWithdrawClick}
                        disabled={!canWithdraw}
                        className="flex h-12 items-center rounded-full border border-danger bg-white px-6.5 text-lg font-bold text-danger shadow-[0px_6px_16px_0px_rgba(229,72,77,0.25)] transition-colors enabled:hover:bg-danger enabled:hover:text-white disabled:opacity-40"
                    >
                        탈퇴하기
                    </button>
                </div>
            </div>
        </div>
    );
}
