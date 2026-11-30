import LoginGuard from "@/components/common/LoginGuard";
import PaymentInfoContainer from "./_component/PaymentInfoContainer";

// 마이페이지 · 결제정보 수정 (구독 정보 / 결제 수단 / 결제 내역)
export default function PaymentPage() {
    return (
        <LoginGuard>
            <PaymentInfoContainer />
        </LoginGuard>
    );
}
