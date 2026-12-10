"use client"

import { getMySanctionApi } from "@/api/sanction/sanction.api";
import { PostSort, PostSortLabel } from "@/enums/post.enum";
import useAuthStore from "@/stores/useAuthStore";
import { MySanction } from "@/types/sanction/sanction.type";
import { ChevronDown, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { SubmitEvent, useState } from "react";
import SuspensionModal from "./SuspensionModal";

interface PostSearchBarProps {
    keyword: string;
    sort: PostSort;
    onKeywordChange: (keyword: string) => void;
    onSortChange: (sort: PostSort) => void;
}

// 검색창 + 정렬 드롭다운 + 글쓰기 버튼
export default function PostSearchBar({keyword, sort, onKeywordChange, onSortChange}: PostSearchBarProps) {

    const router = useRouter()
    const user = useAuthStore((state) => state.user);

    // 정지 중이면 팝업에 보여 줄 정지 정보 (null이면 팝업 닫힘)
    const [sanction, setSanction] = useState<MySanction | null>(null);

    // 입력 중인 검색어 (엔터 전까지는 목록에 반영 안 함)
    const [input, setInput] = useState(keyword);

    // 바깥에서 keyword가 바뀌면(카테고리 클릭으로 초기화 등) 입력창도 맞춰 줌
    const [prevKeyword, setPrevKeyword] = useState(keyword);
    if (keyword !== prevKeyword) {
        setPrevKeyword(keyword);
        setInput(keyword);
    }

    // 엔터 → 검색
    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        onKeywordChange(input.trim());
    }

    // 글쓰기 버튼 클릭 → 로그인 안 했으면 로그인 화면, 정지 중이면 팝업, 아니면 작성 페이지
    // (정지 확인이 실패하면 그냥 이동. 등록할 때 백엔드가 한 번 더 막음)
    const handleWriteClick = async () => {
        if (!user) return router.push("/login");
        try {
            const { data } = await getMySanctionApi();
            if (data?.is_suspended) return setSanction(data);
        } catch {
            // 확인 실패 시 그대로 이동
        }
        router.push("/posts/write")
    }

    return (
        <div className="flex items-stretch gap-3">
            <form onSubmit={handleSubmit} className="flex w-84 items-center gap-2.25 rounded-full border border-[#CFE9E4] bg-white px-4.5 py-3.5 focus-within:border-sub">
                <Search className="size-4.5 shrink-0 text-ink-500" />
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="제목, 내용으로 검색"
                    className="w-full bg-transparent text-base text-ink-900 placeholder:text-[#9AA4B2] focus:outline-none"
                />
            </form>

            {/* 기본 화살표는 숨기고(appearance-none) ChevronDown 아이콘을 따로 배치 */}
            <div className="relative">
                <select
                    value={sort}
                    onChange={(e) => onSortChange(e.target.value as PostSort)}
                    className="h-full w-34 appearance-none rounded-full border-[1.5px] border-[#CFE9E4] bg-white pl-6 pr-10 text-base text-ink-700 focus:border-sub focus:outline-none"
                >
                    {Object.values(PostSort).map((s) => (
                        <option key={s} value={s}>{PostSortLabel[s]}</option>
                    ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-5 top-1/2 size-5 -translate-y-1/2 text-ink-700" />
            </div>

            <button
                type="button"
                onClick={handleWriteClick}
                className="rounded-full bg-linear-to-r from-main-dark via-[#1D5466] via-55% to-sub px-5 text-base font-bold text-white"
            >
                글쓰기
            </button>

            {sanction && <SuspensionModal sanction={sanction} onClose={() => setSanction(null)} />}
        </div>
    );
}
