"use client"

import { NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { X } from "lucide-react";
import { NoDragImage } from "./postEditor";

// 글쓰기 에디터 안 사진 한 장 (오른쪽 위 X 버튼으로 빼기)
function ImageNodeView({node, deleteNode}: NodeViewProps) {
    return (
        <NodeViewWrapper className="relative my-3 w-fit max-w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={node.attrs.src} alt="첨부 사진" draggable={false} className="my-0!" />
            <button
                type="button"
                contentEditable={false}
                onMouseDown={(e) => e.preventDefault()} // 버튼 눌러도 커서·선택이 안 바뀌게
                onClick={deleteNode}
                title="사진 빼기"
                className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-ink-900/70 text-white hover:bg-ink-900"
            >
                <X className="size-4" />
            </button>
        </NodeViewWrapper>
    );
}

// 글쓰기 화면용 사진 (드래그 막힘 + 삭제 버튼). S3 파일은 그대로 두고 글에서만 뺌
export const PostEditorImage = NoDragImage.extend({
    addNodeView() {
        return ReactNodeViewRenderer(ImageNodeView);
    },
});
