"use client"

import { ImageOptions } from "@tiptap/extension-image";
import { NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { Crop, X } from "lucide-react";
import { NoDragImage } from "./postEditor";

// 사진 편집 버튼을 누르면 PostForm에 알려 줌 (편집할 사진 주소, 편집 후 새 주소로 바꾸는 함수)
export type ImageEditHandler = (src: string, replace: (newSrc: string) => void) => void;

// 글쓰기 에디터 안 사진 한 장 (오른쪽 위 편집 버튼으로 편집, X 버튼으로 빼기)
function ImageNodeView({node, deleteNode, updateAttributes, extension}: NodeViewProps) {
    const onEdit = extension.options.onEdit as ImageEditHandler | undefined;

    return (
        <NodeViewWrapper className="relative my-3 w-fit max-w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={node.attrs.src} alt="첨부 사진" draggable={false} className="my-0!" />
            {onEdit && (
                <button
                    type="button"
                    contentEditable={false}
                    onMouseDown={(e) => e.preventDefault()} // 버튼 눌러도 커서·선택이 안 바뀌게
                    onClick={() => onEdit(node.attrs.src, (newSrc) => updateAttributes({ src: newSrc }))}
                    title="사진 편집"
                    className="absolute right-10 top-1.5 flex size-7 items-center justify-center rounded-full bg-ink-900/70 text-white hover:bg-ink-900"
                >
                    <Crop className="size-4" />
                </button>
            )}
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

// 글쓰기 화면용 사진 (드래그 막힘 + 편집·삭제 버튼). S3 파일은 그대로 두고 글에서만 뺌
// 편집 버튼은 PostEditorImage.configure({ onEdit }) 로 넘겨줄 때만 보임
export const PostEditorImage = NoDragImage.extend<ImageOptions & { onEdit?: ImageEditHandler }>({
    addOptions() {
        return {
            ...this.parent!(),
            onEdit: undefined,
        };
    },
    addNodeView() {
        return ReactNodeViewRenderer(ImageNodeView);
    },
});
