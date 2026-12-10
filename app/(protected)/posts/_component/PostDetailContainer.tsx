"use client"

import { deletePostApi, getPostDetailApi, togglePostBookmarkApi, togglePostLikeApi } from "@/api/post/post.api";
import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import { toLoginHref } from "@/lib/loginRedirect";
import useAuthStore from "@/stores/useAuthStore";
import { ApiResponseDTO } from "@/types/common/common.type";
import { PostDetail } from "@/types/post/post.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import MyPageToast from "../../my-page/_component/MyPageToast";
import useToast from "../../my-page/_component/useToast";
import CommentSection from "./CommentSection";
import LikeButton from "./LikeButton";
import PostContent from "./PostContent";
import PostDetailHeader from "./PostDetailHeader";
import PostReportModal from "./PostReportModal";
import PostRichContent from "./PostRichContent";
import { isHtmlContent } from "./postEditor";

interface PostDetailContainerProps {
    params: Promise<{id: string}>; // page.tsx에서 받은 params를 그대로 받음
}

// 게시글 상세 화면 (헤더 / 본문 / 공감·북마크·공유 / 댓글)
export default function PostDetailContainer({params}: PostDetailContainerProps) {

    const { id } = use(params); // Suspense 안에서 글 번호 꺼내기
    const postId = Number(id);
    const router = useRouter()
    const queryClient = useQueryClient()
    const user = useAuthStore((state) => state.user)
    const [copied, setCopied] = useState(false)
    const { message: toastMessage, showToast } = useToast() // 화면 위 알림 (마이페이지와 같은 모양)
    const [reportOpen, setReportOpen] = useState(false) // 신고 팝업

    // 상세 조회
    const { data, isLoading, error } = useQuery({
        queryKey: ["post", postId],
        queryFn: () => getPostDetailApi(postId)
    });
    const post = data?.data ?? undefined;

    // 상세 캐시의 일부 값만 바꾸기 (좋아요·북마크 후 다시 조회하지 않도록 → 조회수 안 올라감)
    const updateDetailCache = (patch: Partial<PostDetail>) => {
        queryClient.setQueryData<ApiResponseDTO<PostDetail>>(["post", postId], (prev) =>
            prev?.data ? { ...prev, data: { ...prev.data, ...patch } } : prev
        );
    }

    // 삭제
    const deleteMutation = useMutation({
        mutationFn: () => deletePostApi(postId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            router.push("/posts");
        },
        onError: (err) => console.error(err.message)
    });

    // 좋아요 토글
    const likeMutation = useMutation({
        mutationFn: () => togglePostLikeApi(postId),
        onSuccess: (res) => {
            if (!res.data) return;
            updateDetailCache({ is_liked: res.data.is_liked, post_like_count: res.data.post_like_count });
            queryClient.invalidateQueries({ queryKey: ["posts"] });
        },
        onError: (err) => console.error(err.message)
    });

    // 북마크 토글
    const bookmarkMutation = useMutation({
        mutationFn: () => togglePostBookmarkApi(postId),
        onSuccess: (res) => {
            if (!res.data) return;
            updateDetailCache({ is_bookmarked: res.data.is_bookmarked });
        },
        onError: (err) => console.error(err.message)
    });

    if(isLoading) return <Loading />
    if(error || !post) return <ErrorComponent />

    // 로그인한 사람이 글쓴이인지 (수정·삭제 버튼 노출)
    const isOwner = user?.user_id === post.user.user_id;

    // 수정 버튼 클릭 → 수정 페이지 이동
    const handleEditClick = () => {
        router.push(`/posts/${id}/edit`)
    }

    // 삭제 버튼 클릭
    const handleDeleteClick = () => {
        if (!window.confirm("게시글을 삭제할까요?")) return;
        deleteMutation.mutate();
    }

    // 공감(좋아요) 버튼 클릭 (비로그인이면 로그인 페이지로)
    const handleLikeClick = () => {
        if (!user) return router.push(toLoginHref());
        likeMutation.mutate();
    }

    // 북마크 버튼 클릭 (비로그인이면 로그인 페이지로)
    const handleBookmarkClick = () => {
        if (!user) return router.push(toLoginHref());
        bookmarkMutation.mutate();
    }

    // 신고 버튼 클릭 (비로그인이면 로그인 페이지로)
    const handleReportClick = () => {
        if (!user) return router.push(toLoginHref());
        setReportOpen(true);
    }

    // 공유 버튼 클릭 → 현재 주소 복사
    const handleShareClick = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            showToast("링크가 복사됐어요");
        } catch (err) {
            console.error(err);
        }
    }

    const pillClass = "flex items-center gap-1 whitespace-pre rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)] transition-colors hover:bg-surface";

    return (
        <main className="mx-auto w-[90%] max-w-360 pb-50 pt-20">
            <MyPageToast message={toastMessage} compact />

            <Link href="/posts" className="mt-20 ml-12 inline-block whitespace-pre text-base font-medium text-ink-500">{"←  목록으로"}</Link>

            <article className="mt-10 px-10.5">
                <PostDetailHeader
                    post={post}
                    isOwner={isOwner}
                    onEdit={handleEditClick}
                    onDelete={handleDeleteClick}
                    onReport={handleReportClick}
                />

                {/* 본문 */}
                {/* 에디터로 쓴 글(HTML)은 사진이 글 사이에 들어 있음 / 예전 글은 서식 기호 글 + 아래에 사진 */}
                <div className="mt-11.25 p-5.25 text-lg leading-[1.75] text-ink-500">
                    {isHtmlContent(post.post_content) ? (
                        <PostRichContent html={post.post_content} />
                    ) : (
                        <PostContent content={post.post_content} />
                    )}
                </div>

                {/* 첨부 사진 (예전 글만, 순서대로) */}
                {!isHtmlContent(post.post_content) && post.images?.length > 0 && (
                    <div className="mt-6 flex flex-col items-start gap-4 px-5.25">
                        {post.images.map((image) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={image.image_id} src={image.image_url} alt={`첨부 이미지 ${image.image_sort_order + 1}`} draggable={false} className="max-h-120 rounded-xl" />
                        ))}
                    </div>
                )}

                {/* 공감 / 북마크 / 공유 (오른쪽 정렬, 아래에 댓글과 나누는 선) */}
                <div className="mt-6.75 flex items-center justify-end gap-2 border-b border-[#CFE9E4] pb-6">
                    <LikeButton
                        likeCount={post.post_like_count}
                        isLiked={post.is_liked}
                        disabled={likeMutation.isPending}
                        onLike={handleLikeClick}
                    />
                    <button type="button" onClick={handleBookmarkClick} disabled={bookmarkMutation.isPending} className={pillClass}>
                        <Bookmark className={`size-4 ${post.is_bookmarked ? "fill-main text-main" : ""}`} />
                        {post.is_bookmarked ? "북마크됨" : "북마크"}
                    </button>
                    <button type="button" onClick={handleShareClick} className={pillClass}>
                        <Send className="size-4" />
                        {copied ? "링크 복사됨" : "공유"}
                    </button>
                </div>

                <CommentSection
                    postId={postId}
                    postAuthorId={post.user.user_id}
                    comments={post.comments}
                    commentCount={post.post_comment_count}
                />
            </article>

            {reportOpen && (
                <PostReportModal postId={postId} postTitle={post.post_title} onClose={() => setReportOpen(false)} />
            )}
        </main>
    );
}
