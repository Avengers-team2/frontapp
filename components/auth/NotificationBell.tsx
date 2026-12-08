// Lucian UX/UI Prompt #074 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#074
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// 로그인 후 종 아이콘과 알림 패널. 누르거나 올리면 패널이 펼쳐지고, Esc로 닫는다.

type NotificationKind = "comment" | "reply" | "like" | "deadline";
type NotificationItem = {
    id: number;
    kind: NotificationKind;
    title: string;
    href: string;
    time: string;
    desc?: string; // 문장으로 직접 쓸 안내 (있으면 개수 문구 대신 이것을 쓴다)
    count?: number; // 댓글·좋아요 개수
    dday?: number; // 마감까지 남은 일수
};

// 댓글 탭에 묶이는 알림 종류
const COMMENT_KINDS: NotificationKind[] = ["comment", "reply"];

function fetchNotifications(): Promise<NotificationItem[]> {
    return Promise.resolve([]);
}

// 알림이 이 개수 이상이면 앞의 몇 개만 보여 주고 "..." 로 줄인다
const COLLAPSE_AT = 3;
const PREVIEW_COUNT = 2;
// 전체 탭: 이 개수 이상이면 앞의 몇 개만 보여 준다
const ALL_COLLAPSE_AT = 6;
const ALL_PREVIEW_COUNT = 5;

const TABS: { key: "all" | NotificationKind; label: string }[] = [
    { key: "all", label: "전체" },
    { key: "comment", label: "댓글" },
    { key: "like", label: "좋아요" },
    { key: "deadline", label: "지원사업" },
];

const KIND_META: Record<NotificationKind, { icon: string; bg: string }> = {
    comment: { icon: "💬", bg: "linear-gradient(140deg,#8B6CFF,#5B8CFF)" },
    reply: { icon: "↩", bg: "linear-gradient(140deg,#3D8BFF,#22C3A6)" },
    like: { icon: "♥", bg: "linear-gradient(140deg,#FF7A93,#B04FD0)" },
    deadline: { icon: "⏰", bg: "linear-gradient(140deg,#FFB547,#FF7A45)" },
};

function describe(item: NotificationItem): string {
    if (item.desc) return item.desc;
    if (item.kind === "comment") return `새 댓글 ${item.count}개`;
    if (item.kind === "like") return `좋아요 ${item.count}개`;
    return `마감 D-${item.dday}`;
}

export default function NotificationBell({ variant }: { variant: "dark" | "white" }) {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<NotificationItem[]>([]);
    const [tab, setTab] = useState<"all" | NotificationKind>("all");
    // 읽은 알림 번호 (모두 읽음 또는 항목을 누르면 여기에 들어간다)
    const [readIds, setReadIds] = useState<number[]>([]);
    const isRead = (id: number) => readIds.includes(id);
    const unreadCount = items.filter((item) => !isRead(item.id)).length;
    const markRead = (id: number) => setReadIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
    const markAllRead = () => setReadIds(items.map((item) => item.id));
    const removeItem = (id: number) => setItems((list) => list.filter((item) => item.id !== id));

    useEffect(() => {
        let cancelled = false;
        fetchNotifications().then((data) => {
            if (!cancelled) setItems(data);
        });
        return () => {
            cancelled = true;
        };
    }, []);


    // 기본은 살짝 불투명한 바탕, 올리면 더 진해진다
    const tone = variant === "dark"
        ? "text-white bg-white/20 hover:bg-white/35"
        : "text-[#1F3A5F] bg-white/50 hover:bg-white/70";

    const filtered = items.filter((item) =>
        tab === "all" || (tab === "comment" ? COMMENT_KINDS.includes(item.kind) : item.kind === tab),
    );
    // 전체 탭은 6개 이상이면 5개만, 종류 탭은 3개 이상이면 2개만 보여 준다. 삭제하면 아래 것이 올라온다
    const isAllTab = tab === "all";
    const limit = isAllTab
        ? (filtered.length >= ALL_COLLAPSE_AT ? ALL_PREVIEW_COUNT : filtered.length)
        : (filtered.length >= COLLAPSE_AT ? PREVIEW_COUNT : filtered.length);
    const collapsed = limit < filtered.length;
    const visible = filtered.slice(0, limit);
    const moreHref = tab === "deadline" ? "/support" : "/my-page";

    return (
        <div
            className="relative"
            onPointerEnter={() => setOpen(true)}
            onPointerLeave={() => setOpen(false)}
            onKeyDown={(e) => {
                if (e.key === "Escape" && open) setOpen(false);
            }}
        >
            <style>{`
                @keyframes notif-bell-ring {
                    10% { transform: rotate(18deg); }
                    25% { transform: rotate(-16deg); }
                    40% { transform: rotate(12deg); }
                    55% { transform: rotate(-8deg); }
                    70% { transform: rotate(4deg); }
                }
                @keyframes notif-row-in {
                    from { opacity: 0; transform: translateY(-8px); }
                    to { opacity: 1; transform: none; }
                }
                .notif-bell-ring svg { animation: notif-bell-ring 0.9s cubic-bezier(0.2, 0.8, 0.2, 1); transform-origin: 50% 15%; }
                .notif-row { animation: notif-row-in 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
                @media (prefers-reduced-motion: reduce) {
                    .notif-bell-ring svg, .notif-row { animation: none; }
                }
            `}</style>

            <button
                type="button"
                aria-label="알림"
                aria-haspopup="true"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={`relative flex size-10 items-center justify-center rounded-full transition-colors ${tone}`}
            >
                {/* public/assets/icons/header_notification_icon.svg 와 같은 모양. 색은 글자색(currentColor)을 따른다 */}
                <svg viewBox="0 0 640 640" className="size-[22px]" fill="currentColor" aria-hidden="true">
                    <path d="M320 64C306.7 64 296 74.7 296 88L296 97.7C214.6 109.3 152 179.4 152 264L152 278.5C152 316.2 142 353.2 123 385.8L101.1 423.2C97.8 429 96 435.5 96 442.2C96 463.1 112.9 480 133.8 480L506.2 480C527.1 480 544 463.1 544 442.2C544 435.5 542.2 428.9 538.9 423.2L517 385.7C498 353.1 488 316.1 488 278.4L488 263.9C488 179.3 425.4 109.2 344 97.6L344 87.9C344 74.6 333.3 63.9 320 63.9zM488.4 432L151.5 432L164.4 409.9C187.7 370 200 324.6 200 278.5L200 264C200 197.7 253.7 144 320 144C386.3 144 440 197.7 440 264L440 278.5C440 324.7 452.3 370 475.5 409.9L488.4 432zM252.1 528C262 556 288.7 576 320 576C351.3 576 378 556 387.9 528L252.1 528z" />
                </svg>
                {unreadCount > 0 && <span aria-hidden="true" className="absolute right-0 top-0 size-3 rounded-full bg-danger" />}
            </button>

            {/* 아이콘과 패널 사이 틈도 이 영역 안이라, 포인터가 틈을 지나도 패널이 닫히지 않는다 */}
            <div
                className={`absolute right-0 top-full w-[360px] pt-3 transition-[visibility] duration-0 ${
                    open ? "visible delay-0" : "invisible delay-[120ms]"
                }`}
            >
                <div
                    role="region"
                    aria-label="알림"
                    className={`relative origin-[calc(100%-20px)_-32px] rounded-2xl bg-white pb-2 text-[#3D4A5C] ring-1 ring-line shadow-[0_22px_44px_-18px_rgba(0,0,0,0.3),0_4px_12px_-6px_rgba(0,0,0,0.14)] transition-[opacity,scale] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none ${
                        open ? "scale-100 opacity-100 duration-[180ms]" : "scale-[0.97] opacity-0 duration-[120ms]"
                    }`}
                >
                    <span
                        aria-hidden="true"
                        className="absolute -top-[5px] right-[15px] size-2.5 rotate-45 rounded-[2px] border-l border-t border-line bg-white"
                    />

                    {/* 패널 맨 위: 종류 탭과 모두 읽음 */}
                    <div className="flex items-center gap-1.5 px-4 pt-3" role="tablist" aria-label="알림 종류">
                        {TABS.map((t) => {
                            const selected = tab === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => setTab(t.key)}
                                    className={`h-8 rounded-full px-3 text-[13px] font-semibold transition-colors ${
                                        selected ? "bg-main-dark text-white" : "text-ink-500 hover:bg-surface"
                                    }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                        <button
                            type="button"
                            onClick={markAllRead}
                            disabled={unreadCount === 0}
                            className="ml-auto text-[13px] font-medium text-sub-700 hover:text-main-dark disabled:text-ink-300"
                        >
                            모두 읽음
                        </button>
                    </div>

                    <ul className="mt-2 flex flex-col">
                        {visible.length === 0 ? (
                            <li className="px-4 py-6 text-center text-[13px] text-ink-500">알림이 없습니다</li>
                        ) : (
                            visible.map((item) => (
                                <li key={item.id} className="relative">
                                    <Link
                                        href={item.href}
                                        onClick={() => {
                                            markRead(item.id);
                                            setOpen(false);
                                        }}
                                        className="notif-row flex items-center gap-3 py-2.5 pl-4 pr-10 hover:bg-surface"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[15px] text-white transition-opacity ${
                                                isRead(item.id) ? "opacity-40 grayscale" : ""
                                            }`}
                                            style={{ background: KIND_META[item.kind].bg }}
                                        >
                                            {KIND_META[item.kind].icon}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <b className={`block truncate text-[14px] font-bold ${isRead(item.id) ? "text-ink-500" : "text-ink-900"}`}>{item.title}</b>
                                            <span className="block truncate whitespace-nowrap text-[13px] text-ink-500">
                                                {describe(item)} · {item.time}
                                            </span>
                                        </span>
                                    </Link>
                                    <button
                                        type="button"
                                        aria-label="알림 삭제"
                                        onClick={() => removeItem(item.id)}
                                        className="absolute right-3 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[16px] leading-none text-ink-300 hover:bg-surface hover:text-ink-700"
                                    >
                                        ×
                                    </button>
                                </li>
                            ))
                        )}
                    </ul>

                    {collapsed && (
                        <div className="flex items-center justify-between px-4 pb-1 pt-1 text-[14px] text-[#333]">
                            <span>...</span>
                            <Link href={moreHref} onClick={() => setOpen(false)} className="text-[13px] font-medium text-ink-500 hover:text-ink-900">
                                더보기 ›
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
