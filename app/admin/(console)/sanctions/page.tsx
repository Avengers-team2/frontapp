import AdminSanctionsContainer from "./_component/AdminSanctionsContainer";

// 관리자 화면은 로그인 확인 후에 본문을 그려서 Instant 검사 대상에서 뺀다
export const instant = false;

// 관리자 · 제재 회원 (경고·정지)
export default function page() {
    return <AdminSanctionsContainer />;
}
