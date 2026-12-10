"use client";

import { useEffect, useRef, useState } from "react";
import { PostDetail } from "@/types/post/post.type";
import PostCategoryBadge from "./PostCategoryBadge";

interface PostDetailHeaderProps {
    post: PostDetail;
    isOwner: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onReport?: () => void; // 다른 사람 글일 때 신고 메뉴
}

// 날짜 → "2026.11.04 14:20" 형식
const formatDateTime = (value: string) => {
    const d = new Date(value);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 상세 헤더 (제목 / 점 세 개 메뉴 / 작성자·작성일시·조회·댓글 수 / 분류 배지)
// 점 세 개 메뉴: 내 글은 수정·삭제, 다른 사람 글은 신고
export default function PostDetailHeader({post, isOwner, onEdit, onDelete, onReport}: PostDetailHeaderProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const hasMenu = isOwner || !!onReport;

    // 메뉴 밖을 누르거나 Esc 를 누르면 닫는다
    useEffect(() => {
        if (!menuOpen) return;
        const onMouseDown = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMenuOpen(false);
        };
        document.addEventListener("mousedown", onMouseDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("mousedown", onMouseDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [menuOpen]);

    // 메뉴 항목을 누르면 메뉴를 닫고 해당 동작을 한다
    const pick = (action: () => void) => () => {
        setMenuOpen(false);
        action();
    };
    const itemClass = "block w-full px-4 py-2.5 text-left text-[14px] font-medium transition-colors hover:bg-surface";

    return (
        <div className="border-b border-[#CFE9E4] bg-white px-5 pb-5 pt-5">
            {/* 제목 줄: 왼쪽 제목, 오른쪽 점 세 개 메뉴 */}
            <div className="flex items-start justify-between gap-4">
                <h1 className="min-w-0 text-3xl font-bold text-ink-900">{post.post_title}</h1>
                {hasMenu && (
                    <div ref={menuRef} className="relative shrink-0">
                        <button
                            type="button"
                            aria-label="게시글 메뉴"
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen((v) => !v)}
                            className="flex size-9 items-center justify-center rounded-full text-[20px] leading-none text-ink-300 transition-colors hover:bg-surface hover:text-ink-700"
                        >
                            ⋯
                        </button>
                        {menuOpen && (
                            <div role="menu" className="absolute right-0 top-full z-10 mt-1 w-28 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.12)]">
                                {isOwner ? (
                                    <>
                                        <button type="button" role="menuitem" onClick={pick(onEdit)} className={`${itemClass} text-ink-700`}>수정</button>
                                        <button type="button" role="menuitem" onClick={pick(onDelete)} className={`${itemClass} text-[#E5533D]`}>삭제</button>
                                    </>
                                ) : (
                                    onReport && (
                                        <button type="button" role="menuitem" onClick={pick(onReport)} className={`${itemClass} text-danger`}>신고</button>
                                    )
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* 정보 줄: 왼쪽 작성자·작성일시·조회·댓글 수, 오른쪽 분류 배지 */}
            <div className="mt-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="size-11.25 shrink-0 rounded-full bg-sub" />
                    <div className="flex flex-col gap-0.5">
                        <p className="text-[17px] font-bold text-ink-900">{post.user.user_nickname ?? "알 수 없음"}</p>
                        <p className="whitespace-pre text-[15px] text-ink-400">
                            {`${formatDateTime(post.post_created_at)}  ·  조회 ${post.post_view_count.toLocaleString()}  ·  댓글 ${post.post_comment_count}`}
                        </p>
                    </div>
                </div>
                <div className="shrink-0">
                    <PostCategoryBadge category={post.post_category} size="md" />
                </div>
            </div>
        </div>
    );
}
