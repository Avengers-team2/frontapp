import ResetOnLeave from "@/components/common/ResetOnLeave";
import AnalysisFormContainer from "./_component/AnalysisFormContainer";

export default function AnalysisPage() {
    return (
        <div>
            {/* 다른 페이지로 나갔다 오면 빈 입력창으로 (작성 중인 내용은 "이어서 할까요?"로 불러옴) */}
            <ResetOnLeave>
                <AnalysisFormContainer />
            </ResetOnLeave>
        </div>
    );
}