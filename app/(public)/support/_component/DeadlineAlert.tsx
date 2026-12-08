"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { DeadlineAlertItem, getDeadlineAlerts } from "@/api/support/support.api";

const DISMISS_KEY = "support:deadline-alert-dismissed";

const today = () => new Date().toLocaleDateString("sv-SE");

type DeadlineAlertProps = {
    refreshKey: number;
};

export default function DeadlineAlert({ refreshKey }: DeadlineAlertProps) {
    const [items, setItems] = useState<DeadlineAlertItem[]>([]);
    const [dismissed, setDismissed] = useState(true);

    useEffect(() => {
        try {
            setDismissed(localStorage.getItem(DISMISS_KEY) === today());
        } catch {
            setDismissed(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        getDeadlineAlerts().then((list) => {
            if (!cancelled) setItems(list);
        });
        return () => {
            cancelled = true;
        };
    }, [refreshKey]);

    if (dismissed || items.length === 0) return null;

    const dismiss = () => {
        setDismissed(true);
        try {
            localStorage.setItem(DISMISS_KEY, today());
        } catch {
            return;
        }
    };

    return (
        <aside
            role="status"
            className="mx-auto mt-12 w-full max-w-[760px] rounded-3xl border border-line bg-white px-8 py-6 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
        >
            <div className="flex items-center justify-between gap-4">
                <p className="flex items-center gap-2 text-[18px] font-bold text-ink-900">
                    <Bell aria-hidden className="size-5 text-sub" />
                    관심 지원사업 마감 알림
                </p>
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="오늘 하루 알림 닫기"
                    className="flex size-9 items-center justify-center rounded-full text-ink-400 hover:bg-line-light"
                >
                    <X aria-hidden className="size-5" />
                </button>
            </div>
            <ul className="mt-4 space-y-3">
                {items.map((item) => (
                    <li key={item.key} className="flex items-center gap-3 text-[17px]">
                        <span
                            className={`shrink-0 rounded-full px-3 py-1 text-[14px] font-bold ${
                                item.dday === 0 ? "bg-danger text-white" : "bg-line-light text-ink-700"
                            }`}
                        >
                            {item.dday === 0 ? "D-DAY" : `D-${item.dday}`}
                        </span>
                        {item.detailUrl ? (
                            <a
                                href={item.detailUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="line-clamp-1 text-ink-800 underline-offset-4 hover:underline"
                            >
                                {item.title}
                            </a>
                        ) : (
                            <span className="line-clamp-1 text-ink-800">{item.title}</span>
                        )}
                    </li>
                ))}
            </ul>
        </aside>
    );
}
