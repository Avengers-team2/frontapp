import { Heart } from "lucide-react";

interface LikeButtonProps {
    likeCount?: number;
    isLiked?: boolean;
    disabled?: boolean;
    onLike: () => void;
}

// 공감(좋아요) 버튼 (공감하면 하트가 빨간색으로 채워짐)
export default function LikeButton({likeCount, isLiked, disabled, onLike}: LikeButtonProps) {
    return (
        <button
            type="button"
            onClick={onLike}
            disabled={disabled}
            className="flex items-center gap-1 whitespace-pre rounded-full border border-line bg-white px-3.5 py-2 text-[13px] font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)] transition-colors hover:bg-surface"
        >
            <Heart className={`size-4 ${isLiked ? "fill-danger text-danger" : ""}`} />
            {`공감 ${likeCount ?? 0}`}
        </button>
    );
}
