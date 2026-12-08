import LoginGuard from "@/components/common/LoginGuard";
import MyInquiryContainer from "../_component/MyInquiryContainer";
import MyPageShell from "../_component/MyPageShell";

// 마이페이지 · 문의하기 (내 문의 내역 + [문의 작성하기] 버튼)
export default function MyInquiryPage() {
    return (
        <LoginGuard>
            <MyPageShell>
                <MyInquiryContainer />
            </MyPageShell>
        </LoginGuard>
    );
}
