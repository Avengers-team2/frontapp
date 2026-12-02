"use client";

import Link from "next/link";
import { ReactNode, SubmitEvent, useState } from "react";

// ----- 페이지 제목 -----
export function AdminPageHeader({
    title,
    description,
    action,
    backHref,
    backLabel,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
    backHref?: string;
    backLabel?: string;
}) {
    return (
        <div className="mb-8 flex items-end justify-between gap-6">
            <div>
                {backHref && (
                    <Link href={backHref} className="mb-2 inline-block text-[13px] text-[#6B7280] hover:text-[#111827]">
                        ← {backLabel}
                    </Link>
                )}
                <h1 className="text-[26px] font-bold">{title}</h1>
                {description && <p className="mt-2 text-[15px] text-[#6B7280]">{description}</p>}
            </div>
            {action}
        </div>
    );
}

// ----- 흰 카드 -----
export function AdminCard({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <section className={`rounded-2xl border border-[#E5E7EB] bg-white ${className}`}>{children}</section>;
}

// ----- 탭 -----
export function AdminTabs<T extends string>({
    tabs,
    value,
    onChange,
}: {
    tabs: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
}) {
    return (
        <div className="flex gap-2">
            {tabs.map((tab) => (
                <button
                    key={tab.value}
                    type="button"
                    onClick={() => onChange(tab.value)}
                    className={`rounded-full px-5 py-2 text-[13px] ${
                        value === tab.value ? "bg-[#111827] font-bold text-white" : "bg-[#F3F4F6] text-[#4B5563]"
                    }`}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
}

// ----- 검색창 (엔터로 검색) -----
export function AdminSearch({ onSearch, placeholder = "검색어를 입력하세요" }: { onSearch: (keyword: string) => void; placeholder?: string }) {
    const [value, setValue] = useState("");
    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        onSearch(value.trim());
    };
    return (
        <form onSubmit={handleSubmit}>
            <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="h-9 w-[260px] rounded-lg border border-[#D1D5DB] px-3 text-[13px] outline-none placeholder:text-[#9CA3AF] focus:border-[#3B82F6]"
            />
        </form>
    );
}

// ----- 상태 뱃지 -----
const badgeTone = {
    green: "bg-[#DCFCE7] text-[#15803D]",
    red: "bg-[#FEE2E2] text-[#B91C1C]",
    purple: "bg-[#EDE9FE] text-[#6D28D9]",
    yellow: "bg-[#FEF3C7] text-[#B45309]",
    gray: "bg-[#F3F4F6] text-[#4B5563]",
    blue: "bg-[#DBEAFE] text-[#1D4ED8]",
};
export type BadgeTone = keyof typeof badgeTone;

export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
    return (
        <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${badgeTone[tone]}`}>
            {children}
        </span>
    );
}

// ----- 표 -----
export function AdminTable({ headers, children }: { headers: string[]; children: ReactNode }) {
    return (
        <table className="w-full table-fixed text-left text-[14px]">
            <thead>
                <tr className="bg-[#F9FAFB] text-[13px] text-[#6B7280]">
                    {headers.map((header) => (
                        <th key={header} className="px-6 py-3 font-normal">{header}</th>
                    ))}
                </tr>
            </thead>
            <tbody>{children}</tbody>
        </table>
    );
}

export const tdClass = "border-b border-[#F3F4F6] px-6 py-3.5 truncate";

// 표 안에 데이터가 없거나 불러오는 중일 때 한 줄
export function TableMessage({ colSpan, children }: { colSpan: number; children: ReactNode }) {
    return (
        <tr>
            <td colSpan={colSpan} className="px-6 py-16 text-center text-[14px] text-[#9CA3AF]">
                {children}
            </td>
        </tr>
    );
}

// ----- 페이지 번호 -----
const GROUP_SIZE = 5;
export function AdminPagination({
    page,
    totalPages,
    onChange,
}: {
    page: number;
    totalPages?: number;
    onChange: (page: number) => void;
}) {
    if (!totalPages || totalPages <= 1) return null;
    const start = Math.floor((page - 1) / GROUP_SIZE) * GROUP_SIZE + 1;
    const end = Math.min(start + GROUP_SIZE - 1, totalPages);
    const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    const buttonClass = "flex size-8 items-center justify-center rounded-md text-[13px]";

    return (
        <nav className="flex items-center justify-center gap-1 py-6">
            <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} className={`${buttonClass} text-[#6B7280] disabled:opacity-30`}>‹</button>
            {pages.map((p) => (
                <button
                    key={p}
                    type="button"
                    onClick={() => onChange(p)}
                    className={`${buttonClass} ${p === page ? "bg-[#3B82F6] font-bold text-white" : "text-[#4B5563] hover:bg-[#F3F4F6]"}`}
                >
                    {p}
                </button>
            ))}
            <button type="button" disabled={page === totalPages} onClick={() => onChange(page + 1)} className={`${buttonClass} text-[#6B7280] disabled:opacity-30`}>›</button>
        </nav>
    );
}

// ----- 버튼 -----
export const primaryButtonClass =
    "inline-flex h-11 items-center justify-center rounded-lg bg-[#3B82F6] px-6 text-[14px] font-bold text-white disabled:opacity-60";
export const secondaryButtonClass =
    "inline-flex h-11 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white px-6 text-[14px] text-[#374151] disabled:opacity-60";
export const dangerButtonClass =
    "inline-flex h-11 items-center justify-center rounded-lg bg-[#E5484D] px-6 text-[14px] font-bold text-white disabled:opacity-60";

// ----- 날짜·금액 -----
const pad = (n: number) => String(n).padStart(2, "0");

export const formatDate = (iso: string | null | undefined) => {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
};

export const formatDateTime = (iso: string | null | undefined) => {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${formatDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatWon = (amount: number | null | undefined) =>
    amount == null ? "-" : `${Number(amount).toLocaleString("ko-KR")}원`;

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "요청에 실패했습니다.");
