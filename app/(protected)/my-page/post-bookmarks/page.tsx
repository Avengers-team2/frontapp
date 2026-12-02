import LoginGuard from "@/components/common/LoginGuard";
import MyBookmarkedPostList from "../_component/MyBookmarkedPostList";
import MyPageShell from "../_component/MyPageShell";

// 마이페이지 · 관심 게시글 (게시글 상세에서 북마크한 글)
export default function PostBookmarksPage() {
    return (
        <LoginGuard>
            <MyPageShell>
                <MyBookmarkedPostList />
            </MyPageShell>
        </LoginGuard>
    );
}
