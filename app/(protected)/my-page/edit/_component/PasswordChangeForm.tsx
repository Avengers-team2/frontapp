"use client"

import useAuthStore from "@/stores/useAuthStore";
import { useMutation } from "@tanstack/react-query";
import { SubmitEvent, useState } from "react";
import { changePasswordApi } from "../_lib/profile.api";
import { errorClass, helperClass, inputClass, labelClass, secondaryButtonClass, sectionTitleClass } from "./fieldStyle";

interface PasswordChangeFormProps {
    onChanged: () => void;
}

// 영문 · 숫자 · 특수문자를 섞어 8자 이상
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

// 비밀번호 변경
export default function PasswordChangeForm({onChanged}: PasswordChangeFormProps) {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");

    const isRuleError = next.length > 0 && !PASSWORD_RULE.test(next);
    const isMismatch = confirm.length > 0 && next !== confirm;
    const user = useAuthStore((state) => state.user);

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);     // "비밀번호를 변경할까요?" 팝업
    const [currentError, setCurrentError] = useState<string | null>(null); // 현재 비밀번호 칸 아래 빨간 글 (서버가 틀렸다고 할 때)

    // 새 비밀번호 저장 (PUT /users/me/password, 백엔드가 현재 비밀번호 확인)
    // 현재 비밀번호가 틀리면 칸 아래 빨간 글, 그 밖의 실패는 알림창
    const passwordMutation = useMutation({
        mutationFn: () => changePasswordApi(current, next),
        onSuccess: () => {
            setIsConfirmOpen(false);
            setCurrent("");
            setNext("");
            setConfirm("");
            setCurrentError(null);
            onChanged();
        },
        onError: (error) => {
            setIsConfirmOpen(false);
            if (error.message.includes("현재 비밀번호")) setCurrentError(error.message);
            else window.alert(error.message);
        },
    });

    const canSubmit = current.length > 0 && PASSWORD_RULE.test(next) && next === confirm && !passwordMutation.isPending;

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!canSubmit) return;
        if (!user) {
            window.alert("로그인 정보가 없어요. 다시 로그인해 주세요.");
            return;
        }
        setIsConfirmOpen(true); // 바로 바꾸지 않고 확인 팝업부터
    }

    return (
        <form id="password" onSubmit={handleSubmit} className="scroll-mt-34">
            <h2 className={sectionTitleClass}>비밀번호 변경</h2>

            <label className="mt-8 block">
                <p className={labelClass}>현재 비밀번호</p>
                <input
                    type="password"
                    value={current}
                    onChange={(e) => {
                        setCurrent(e.target.value);
                        setCurrentError(null); // 다시 입력하면 빨간 글 지우기
                    }}
                    className={`mt-3 ${inputClass} ${currentError ? "border-danger" : ""}`}
                />
                {currentError && <p className={errorClass}>{currentError}</p>}
            </label>

            <label className="mt-7 block">
                <p className={labelClass}>새 비밀번호</p>
                <input
                    type="password"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    className={`mt-3 ${inputClass} ${isRuleError ? "border-danger" : ""}`}
                />
                <p className={isRuleError ? errorClass : helperClass}>영문 · 숫자 · 특수문자를 섞어 8자 이상</p>
            </label>

            <label className="mt-7.5 block">
                <p className={labelClass}>새 비밀번호 확인</p>
                <input
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className={`mt-3 ${inputClass} ${isMismatch ? "border-danger" : ""}`}
                />
                {isMismatch && <p className={errorClass}>새 비밀번호와 일치하지 않아요. 확인 후 다시 입력해 주세요.</p>}
            </label>

            <button type="submit" disabled={!canSubmit} className={`mt-12 ${secondaryButtonClass} disabled:opacity-40`}>
                비밀번호 변경
            </button>

            {/* 변경 확인 팝업 (삭제 확인 팝업과 같은 모양, 버튼만 남색) */}
            {isConfirmOpen && (
                <div className="fixed inset-0 z-110 flex items-center justify-center bg-ink-900/50" onClick={() => setIsConfirmOpen(false)}>
                    <div className="w-130 rounded-[28px] bg-white p-9" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-[28px] font-bold leading-[1.4] text-ink-900">비밀번호를 변경할까요?</h2>
                        <div className="mt-9 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setIsConfirmOpen(false)}
                                className="flex h-12 items-center rounded-full border border-line bg-white px-6.5 text-lg font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                            >
                                취소
                            </button>
                            <button
                                type="button"
                                onClick={() => passwordMutation.mutate()}
                                disabled={passwordMutation.isPending}
                                className="flex h-12 items-center rounded-full border border-main-dark bg-white px-6.5 text-lg font-bold text-main-dark transition-colors enabled:hover:bg-main-dark enabled:hover:text-white disabled:opacity-40"
                            >
                                {passwordMutation.isPending ? "변경 중..." : "변경"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </form>
    );
}
