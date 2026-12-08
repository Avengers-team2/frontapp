import LoginGuard from "@/components/common/LoginGuard";
import InquiryWriteForm from "../../_component/InquiryWriteForm";
import MyPageShell from "../../_component/MyPageShell";

// 마이페이지 · 문의 작성 (등록·취소하면 /my-page/inquiry 목록으로)
export default function MyInquiryWritePage() {
    return (
        <LoginGuard>
            <MyPageShell activeHref="/my-page/inquiry">
                <InquiryWriteForm />
            </MyPageShell>
        </LoginGuard>
    );
}
