"use client"

import { clearUserDrafts } from "@/lib/formDraft";
import useAuthStore from "@/stores/useAuthStore";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useEffect, useState } from "react";

interface ReactQueryProviderProps {
    children: ReactNode
}

export default function ReactQueryProvider({children}: ReactQueryProviderProps) {

    const [queryClient] = useState(() => (
        new QueryClient({
            defaultOptions: {
                queries: {
                    staleTime: 1000 * 60 * 5, // 캐싱 5분
                    refetchOnWindowFocus: false // 윈도우 포커스시 refetching false
                }
            }
        })
    ))

    // 로그인한 사람이 바뀌면(로그아웃 · 탈퇴 · 다른 계정 로그인) 이전 사람의 데이터를 지움
    // 1) React Query 캐시 전부 비우기 → 다른 계정에 이전 사람의 구독 여부 등이 보이지 않게
    // 2) 로그아웃·탈퇴면 이전 사람의 작성 중인 내용(임시 저장)도 지우기
    // (닉네임·사진 수정처럼 같은 사람이면 그대로 둠)
    useEffect(() => {
        let prevUserId = useAuthStore.getState().user?.user_id ?? null;
        return useAuthStore.subscribe((state) => {
            const userId = state.user?.user_id ?? null;
            if (userId === prevUserId) return;
            if (prevUserId !== null) clearUserDrafts(prevUserId);
            prevUserId = userId;
            queryClient.clear();
        });
    }, [queryClient]);

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
}