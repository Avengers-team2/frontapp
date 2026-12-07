import Image from "@tiptap/extension-image";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

// 게시판 글쓰기 에디터(Tiptap) 공용 설정 — 글쓰기 화면과 상세 화면이 같이 씀

// 사진은 마우스로 끌어서 옮기지 못하게 (draggable: false)
export const NoDragImage = Image.extend({ draggable: false });

// 쓰는 기능만 켬: 굵게 · 기울임 · 밑줄 · 목록 · 링크 (+ 사진)
export const postStarterKit = StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: {
            openOnClick: false,
            autolink: true,
            defaultProtocol: "https",
            HTMLAttributes: { target: "_blank", rel: "noopener noreferrer" },
        },
});

// 상세 화면(읽기 전용)용. 글쓰기 화면은 삭제 버튼 달린 사진(PostEditorImage.tsx)을 씀
export const postEditorExtensions = [postStarterKit, NoDragImage];

// 본문 모양 (글쓰기 칸·상세 화면 공통)
export const POST_CONTENT_CLASS = [
    "text-lg leading-[1.75] text-ink-500 focus:outline-none",
    "[&_p]:min-h-7",
    "[&_strong]:font-bold [&_strong]:text-ink-900",
    "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
    "[&_a]:text-sub-700 [&_a]:underline",
    "[&_img]:my-3 [&_img]:block [&_img]:h-auto [&_img]:max-h-120 [&_img]:max-w-full [&_img]:rounded-xl",
    "[&_img.ProseMirror-selectednode]:outline-2 [&_img.ProseMirror-selectednode]:outline-sub",
].join(" ");

// 예전 글(서식 기호 글 + 아래에 사진)인지, 에디터로 쓴 HTML 글인지 구분
export const isHtmlContent = (content: string) => /^\s*<(p|ul|ol|img|br)[\s>/]/i.test(content);

const escapeHtml = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// 한 줄 안의 예전 서식 기호(**굵게** __밑줄__ *기울임* [텍스트](주소))를 HTML로
const legacyInline = (line: string) =>
    escapeHtml(line)
        .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
        .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
        .replace(/__([^_\n]+)__/g, "<u>$1</u>")
        .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");

// 예전 글을 수정할 때 에디터에 넣을 HTML로 바꾸기 (사진은 글 아래에 순서대로)
export const legacyToHtml = (content: string, imageUrls: string[]) => {
    const parts: string[] = [];
    let listItems: string[] = [];
    const flushList = () => {
        if (listItems.length === 0) return;
        parts.push(`<ul>${listItems.map((item) => `<li><p>${legacyInline(item)}</p></li>`).join("")}</ul>`);
        listItems = [];
    };
    content.split("\n").forEach((line) => {
        if (line.startsWith("- ")) {
            listItems.push(line.slice(2));
            return;
        }
        flushList();
        parts.push(`<p>${legacyInline(line)}</p>`);
    });
    flushList();
    imageUrls.forEach((url) => parts.push(`<img src="${escapeHtml(url)}">`));
    return parts.join("");
};

// 에디터 안 사진 주소 (위에서부터 순서대로) → 백엔드 post_image_urls 로 보냄
export const collectImageUrls = (editor: Editor) => {
    const urls: string[] = [];
    editor.state.doc.descendants((node) => {
        if (node.type.name === "image" && node.attrs.src) urls.push(node.attrs.src);
    });
    return urls;
};
