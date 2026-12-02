import AdminInquiriesContainer from "./_component/AdminInquiriesContainer";

// 관리자 화면은 로그인 확인 후에 본문을 그려서 Instant 검사 대상에서 뺀다
export const instant = false;

// 관리자 · 문의 관리
export default function page() {
    return <AdminInquiriesContainer />;
}
