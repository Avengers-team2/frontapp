"use client"

import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect } from "react";
import { POST_CONTENT_CLASS, postEditorExtensions } from "./postEditor";

interface PostRichContentProps {
    html: string;
}

// 에디터로 쓴 글(HTML) 보여주기 — 읽기 전용 에디터로 그려서 허용한 서식(굵게·목록·링크·사진 등) 말고는 다 빠짐
export default function PostRichContent({html}: PostRichContentProps) {
    const editor = useEditor({
        extensions: postEditorExtensions,
        content: html,
        editable: false,
        immediatelyRender: false,
        editorProps: { attributes: { class: POST_CONTENT_CLASS } },
    });

    // 글이 바뀌면(수정 후 다시 불러옴) 내용 갈아끼우기
    useEffect(() => {
        if (editor && editor.getHTML() !== html) editor.commands.setContent(html);
    }, [editor, html]);

    return <EditorContent editor={editor} />;
}
