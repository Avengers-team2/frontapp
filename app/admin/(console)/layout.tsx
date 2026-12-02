import { ReactNode } from "react";
import AdminShell from "../_component/AdminShell";

// 관리자 화면은 로그인 확인 후에 본문을 그려서 Instant 검사 대상에서 뺀다
export const instant = false;

// 로그인한 관리자만 보는 화면들 (왼쪽 메뉴 + 본문)
export default function ConsoleLayout({ children }: { children: ReactNode }) {
    return <AdminShell>{children}</AdminShell>;
}
