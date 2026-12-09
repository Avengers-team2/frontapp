import PostForm from "../_component/PostForm";
import LoginGuard from "@/components/common/LoginGuard";
import ResetOnLeave from "@/components/common/ResetOnLeave";

// 게시글 작성 페이지
export default function page() {
    return (
        <>
            <LoginGuard>
                {/* 다른 페이지로 나갔다 오면 빈 글쓰기로 (작성 중인 내용은 "이어서 할까요?"로 불러옴) */}
                <ResetOnLeave>
                    <PostForm mode="create" />
                </ResetOnLeave>
            </LoginGuard>
        </>
    );
}
