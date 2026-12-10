"use client"

import { createPostApi, getPostDetailApi, updatePostApi } from "@/api/post/post.api";
import { uploadImageApi } from "@/api/upload/upload.api";
import DraftRestoreModal from "@/components/common/DraftRestoreModal";
import Loading from "@/components/common/Loading";
import { PostCategoryLabel, PostWritableCategories } from "@/enums/post.enum";
import { loadDraft, removeDraft, saveDraft } from "@/lib/formDraft";
import useAuthStore from "@/stores/useAuthStore";
import { PostCreateRequest } from "@/types/post/post.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Editor, EditorContent, useEditor } from "@tiptap/react";
import { useRouter } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { FieldErrors, useForm, useWatch } from "react-hook-form";
import PostEditorToolbar from "./PostEditorToolbar";
import { collectImageUrls, isHtmlContent, legacyToHtml, POST_CONTENT_CLASS, postStarterKit } from "./postEditor";
import { PostEditorImage } from "./PostEditorImage";
import PostImageEditModal from "./PostImageEditModal";

interface PostFormProps {
    mode: "create" | "edit";
    params?: Promise<{id: string}>; // 수정 모드일 때만 사용 (page.tsx에서 받은 params)
}

const MAX_CONTENT = 5000; // 내용 최대 글자 수
const MAX_TITLE = 200;    // 제목 최대 글자 수 (백엔드 String(200))
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 사진 최대 5MB (백엔드와 같음)
const MAX_IMAGES = 10;                  // 게시글당 사진 최대 장수 (백엔드와 같음)

// 글쓰기 작성 중인 내용 (임시 저장용, 수정 모드는 저장 안 함)
interface PostDraft {
    post_category: PostCreateRequest["post_category"] | "";
    post_title: string;
    post_content: string; // 에디터 HTML (사진 주소 포함)
}

// 글쓰기 / 글 수정 공용 폼 (주제 / 제목 / 내용 / 취소 · 등록)
// 내용은 Tiptap 에디터: 글 사이 원하는 자리에 사진을 넣을 수 있고, 본문은 HTML로 저장
export default function PostForm({mode, params}: PostFormProps) {

    const id = params ? use(params).id : undefined; // Suspense 안에서 글 번호 꺼내기
    const isEdit = mode === "edit";
    const postId = Number(id);
    const router = useRouter()
    const queryClient = useQueryClient()

    const {
        register, handleSubmit, reset, setValue, control,
        formState: {
            isSubmitting, errors
        }
    } = useForm<PostCreateRequest>({mode: "onChange", shouldFocusError: false}) // 입력 안 한 곳으로 이동은 handleInvalid에서 직접 함

    // ===== 입력 안 한 곳으로 스크롤 =====
    const categoryRef = useRef<HTMLDivElement | null>(null); // 주제 영역
    const contentRef = useRef<HTMLDivElement | null>(null);  // 내용 영역

    // 화면 가운데로 부드럽게 스크롤 (위쪽 고정 메뉴에 가리지 않게 center)
    const scrollToField = (el: HTMLElement | null) => {
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // 수정 모드: 기존 글 불러오기 (상세와 같은 queryKey → 캐시가 있으면 재사용)
    const { data: detail, isLoading } = useQuery({
        queryKey: ["post", postId],
        queryFn: () => getPostDetailApi(postId),
        enabled: isEdit
    });

    // ===== 내용 에디터 =====
    const [textLength, setTextLength] = useState(0);       // 글자 수 (사진·서식 제외)
    const [imageUrls, setImageUrls] = useState<string[]>([]); // 본문 안 사진 (위에서부터 순서대로)
    const [contentError, setContentError] = useState(false);
    const [contentHtml, setContentHtml] = useState("");     // 에디터 HTML (임시 저장용)

    // 에디터 내용이 바뀌면 글자 수·사진 목록 다시 세기
    const syncFromEditor = (ed: Editor) => {
        setContentHtml(ed.getHTML());
        setTextLength(ed.getText().length);
        setImageUrls(collectImageUrls(ed));
        if (ed.getText().trim().length > 0 || collectImageUrls(ed).length > 0) setContentError(false);
    }

    // ===== 사진 편집 (본문 사진의 편집 버튼 → 편집 팝업 → 새로 올려서 교체) =====
    // 편집할 사진: 팝업에 띄울 임시 주소(preview) + 편집 후 본문 사진 주소를 바꾸는 함수(replace)
    const [editTarget, setEditTarget] = useState<{ preview: string; replace: (newSrc: string) => void } | null>(null);
    // 이번에 올린 사진의 원본 파일 (S3 주소 → 파일). 있으면 S3에서 다시 받지 않고 이걸로 편집
    // (ref 대신 state 로 한 번만 만들어 두고 안의 값만 바꿔 씀: 에디터 설정에 넘기는 함수가 ref 를 읽으면 React 규칙 검사에 걸려서)
    const [localFiles] = useState(() => new Map<string, File>());

    // 1) 이번에 올린 사진이면 원본 파일로, 아니면 S3 주소에서 사진을 받아서
    // 2) 내 컴퓨터 임시 주소를 만들어 편집 팝업 열기
    const openImageEdit = async (src: string, replace: (newSrc: string) => void) => {
        try {
            let blob: Blob | undefined = localFiles.get(src);
            if (!blob) {
                const response = await fetch(src);
                if (!response.ok) throw new Error();
                blob = await response.blob();
            }
            setEditTarget({ preview: URL.createObjectURL(blob), replace });
        } catch {
            window.alert("이 사진은 불러오지 못해서 편집할 수 없어요. 사진을 빼고 다시 올려 주세요.");
        }
    }

    const closeImageEdit = () => {
        if (editTarget) URL.revokeObjectURL(editTarget.preview); // 임시 주소 정리
        setEditTarget(null);
    }

    // 편집 팝업 "적용" → 편집한 사진을 S3에 새로 올리고 본문 사진 주소를 바꿈 (예전 S3 파일은 그대로 둠)
    const handleImageEditApply = async (file: File) => {
        if (!editTarget) return;
        const url = await uploadOne(file);
        localFiles.set(url, file);
        editTarget.replace(url);
        closeImageEdit();
    }

    const editor = useEditor({
        extensions: [postStarterKit, PostEditorImage.configure({ onEdit: (src, replace) => { openImageEdit(src, replace); } })], // 사진에 편집·X(빼기) 버튼
        content: "",
        immediatelyRender: false, // Next.js 서버 렌더링과 어긋나지 않게
        editorProps: {
            attributes: { class: `min-h-60 p-5 ${POST_CONTENT_CLASS}` },
            handleDrop: () => true, // 끌어다 놓기(사진·글자) 막기
            handleDOMEvents: {
                // 사진을 마우스로 끌기 시작하는 것 막기
                dragstart: (_view, event) => {
                    if (event.target instanceof HTMLImageElement) {
                        event.preventDefault();
                        return true;
                    }
                    return false;
                },
            },
        },
        onUpdate: ({ editor: ed }) => syncFromEditor(ed),
    });

    // 불러온 값으로 폼 채우기 (예전 글은 서식 기호 → HTML, 사진은 글 아래에 붙여서 에디터에 넣음)
    const filled = useRef(false);
    useEffect(() => {
        const post = detail?.data;
        if (!isEdit || !post || !editor || filled.current) return;
        filled.current = true;
        reset({
            post_category: post.post_category,
            post_title: post.post_title,
            post_content: post.post_content,
            post_image_urls: post.images.map((image) => image.image_url)
        });
        const html = isHtmlContent(post.post_content)
            ? post.post_content
            : legacyToHtml(post.post_content, post.images.map((image) => image.image_url));
        editor.commands.setContent(html);
        syncFromEditor(editor);
    }, [detail, isEdit, reset, editor]);

    // 작성 / 수정 저장
    const saveMutation = useMutation({
        mutationFn: (body: PostCreateRequest) => isEdit ? updatePostApi(postId, body) : createPostApi(body),
        onSuccess: (res) => {
            if (!isEdit && userId !== null) removeDraft("post", userId); // 등록했으니 작성 중인 내용 지우기
            queryClient.invalidateQueries({ queryKey: ["posts"] });
            if (isEdit) queryClient.invalidateQueries({ queryKey: ["post", postId] });
            const savedId = res.data?.post_id;
            router.push(savedId ? `/posts/${savedId}` : "/posts");
        },
        onError: (err) => console.error(err.message)
    });

    // 등록 클릭 시 주제·제목 중 입력 안 한 게 있으면 → 1) 위에서부터 첫 번째 빈 곳 찾기 2) 그 자리로 스크롤 (제목이면 커서도 넣기)
    const handleInvalid = (formErrors: FieldErrors<PostCreateRequest>) => {
        if (formErrors.post_category) {
            scrollToField(categoryRef.current);
        } else if (formErrors.post_title) {
            const titleInput = document.querySelector<HTMLInputElement>('input[name="post_title"]');
            scrollToField(titleInput);
            titleInput?.focus({ preventScroll: true }); // 커서만 넣고 스크롤은 위에서 부드럽게
        }
    }

    const onSubmit = async (body: PostCreateRequest) => {
        if (!editor) return;
        const urls = collectImageUrls(editor);
        if (editor.getText().trim().length === 0 && urls.length === 0) {
            setContentError(true);
            scrollToField(contentRef.current); // 내용이 비어 있으면 내용 칸으로 스크롤 + 커서 넣기
            editor.commands.focus(null, { scrollIntoView: false });
            return;
        }
        if (editor.getText().length > MAX_CONTENT) {
            window.alert(`내용은 ${MAX_CONTENT.toLocaleString()}자까지 쓸 수 있어요.`);
            return;
        }
        if (urls.length > MAX_IMAGES) {
            window.alert(`사진은 최대 ${MAX_IMAGES}장까지 넣을 수 있어요.`);
            return;
        }
        try {
            // 본문은 HTML, 사진 목록은 본문 안 순서대로 항상 보냄 (수정 때 빠지면 백엔드가 사진을 전부 지움)
            await saveMutation.mutateAsync({ ...body, post_content: editor.getHTML(), post_image_urls: urls });
        } catch {
            // onError에서 처리
        }
    }

    // 취소 버튼 클릭 → 이전 페이지로
    const handleCancelClick = () => {
        router.back()
    }

    // ===== 내용 서식 버튼 (선택한 글자에 적용) =====
    const handleBold = () => editor?.chain().focus().toggleBold().run();
    const handleItalic = () => editor?.chain().focus().toggleItalic().run();
    const handleUnderline = () => editor?.chain().focus().toggleUnderline().run();
    const handleList = () => editor?.chain().focus().toggleBulletList().run();

    // 링크 넣기: 글자를 선택했으면 그 글자에, 아니면 "링크" 글자를 새로 넣음
    const handleLink = () => {
        if (!editor) return;
        const url = window.prompt("링크 주소를 입력하세요.", "https://");
        if (!url) return;
        const href = url.trim();
        if (!/^https?:\/\/\S+$/.test(href)) {
            window.alert("http:// 또는 https:// 로 시작하는 주소만 넣을 수 있어요.");
            return;
        }
        if (editor.state.selection.empty) {
            editor.chain().focus().insertContent({ type: "text", text: "링크", marks: [{ type: "link", attrs: { href } }] }).run();
        } else {
            editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
        }
    }

    // ===== 사진 업로드 (게시글당 최대 10장, 커서 자리에 들어감) =====
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [uploadingCount, setUploadingCount] = useState(0); // 올리는 중인 사진 수
    const isUploading = uploadingCount > 0;

    // 사진 버튼 클릭 → 파일 선택창 열기 (10장이 차 있으면 안내만)
    const handleImageClick = () => {
        if (imageUrls.length >= MAX_IMAGES) {
            window.alert(`사진은 최대 ${MAX_IMAGES}장까지 올릴 수 있어요.`);
            return;
        }
        fileInputRef.current?.click();
    }

    // 파일 하나를 S3에 올리고 주소 받기
    const uploadOne = async (file: File): Promise<string> => {
        const res = await uploadImageApi(file, "post");
        const url = res.data?.originalUrl ?? res.data?.original_url;
        if (!url) throw new Error("업로드 주소를 받지 못했어요.");
        return url;
    }

    // 여러 장 고르면 검사 → S3에 올리고, 커서가 있던 자리에 고른 순서대로 넣기
    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = ""; // 같은 파일 다시 골라도 동작하게 비움
        if (files.length === 0 || !editor) return;

        const remain = MAX_IMAGES - imageUrls.length;
        const notImage = files.filter((file) => !file.type.startsWith("image/"));
        const tooBig = files.filter((file) => file.type.startsWith("image/") && file.size > MAX_IMAGE_SIZE);
        const valid = files.filter((file) => file.type.startsWith("image/") && file.size <= MAX_IMAGE_SIZE);
        const targets = valid.slice(0, remain);

        const messages: string[] = [];
        if (notImage.length > 0) messages.push(`이미지가 아닌 파일 ${notImage.length}개는 뺐어요.`);
        if (tooBig.length > 0) messages.push(`5MB가 넘는 사진 ${tooBig.length}장은 뺐어요.`);
        if (valid.length > remain) messages.push(`사진은 최대 ${MAX_IMAGES}장이라 ${valid.length - remain}장은 뺐어요.`);
        if (messages.length > 0) window.alert(messages.join("\n"));
        if (targets.length === 0) return;

        setUploadingCount(targets.length);
        const results = await Promise.allSettled(targets.map(uploadOne));
        setUploadingCount(0);

        // 올린 사진의 원본 파일 기억해 두기 (편집할 때 씀)
        results.forEach((r, i) => {
            if (r.status === "fulfilled") localFiles.set(r.value, targets[i]);
        });

        const uploaded = results
            .filter((r): r is PromiseFulfilledResult<string> => r.status === "fulfilled")
            .map((r) => r.value);
        const failedCount = results.length - uploaded.length;
        if (failedCount > 0) window.alert(`사진 ${failedCount}장은 업로드에 실패했어요.`);

        if (uploaded.length > 0) {
            editor.chain().focus().insertContent(uploaded.map((src) => ({ type: "image", attrs: { src } }))).run();
        }
    }

    const selectedCategory = useWatch({ control, name: "post_category" });
    const title = useWatch({ control, name: "post_title" });

    // ===== 작성 중인 내용 임시 저장 (글쓰기만) =====
    // 1) 처음 들어왔을 때 저장된 내용이 있으면 "이어서 할까요?" 팝업
    // 2) 고르기 전(draftReady = false)에는 저장하지 않음 (빈 화면이 저장된 내용을 덮어쓰지 않게)
    // 3) 고른 뒤에는 바뀔 때마다 저장, 다 지우면 저장된 내용도 지움
    // 4) 등록에 성공하면 지움 (saveMutation onSuccess)
    // 글쓰기는 로그인 확인(LoginGuard)이 끝난 뒤 브라우저에서만 그려지므로, 처음 값을 만들 때 바로 저장소를 읽어도 됨
    const userId = useAuthStore((state) => state.user?.user_id ?? null);
    const isDraftBlank = (d: PostDraft) =>
        !d.post_category && !d.post_title.trim() && (!d.post_content || d.post_content === "<p></p>");
    const [savedDraft, setSavedDraft] = useState<PostDraft | null>(() => {
        if (isEdit || userId === null) return null;
        const draft = loadDraft<PostDraft>("post", userId);
        return draft && !isDraftBlank(draft) ? draft : null;
    });
    const [draftReady, setDraftReady] = useState(() => savedDraft === null);

    useEffect(() => {
        if (isEdit || userId === null || !draftReady) return;
        const draft: PostDraft = { post_category: selectedCategory ?? "", post_title: title ?? "", post_content: contentHtml };
        if (isDraftBlank(draft)) removeDraft("post", userId);
        else saveDraft("post", userId, draft);
    }, [isEdit, userId, draftReady, selectedCategory, title, contentHtml]);

    // 팝업 "이어서 작성" → 저장된 주제·제목·내용 다시 채우기
    const handleDraftContinue = () => {
        if (!savedDraft || !editor) return;
        if (savedDraft.post_category) setValue("post_category", savedDraft.post_category);
        setValue("post_title", savedDraft.post_title);
        editor.commands.setContent(savedDraft.post_content);
        syncFromEditor(editor);
        setDraftReady(true);
        setSavedDraft(null);
    }

    // 팝업 "새로 작성" → 저장된 내용 지우고 빈 칸으로
    const handleDraftNew = () => {
        if (userId !== null) removeDraft("post", userId);
        setDraftReady(true);
        setSavedDraft(null);
    }
    const isEmpty = textLength === 0 && imageUrls.length === 0;

    if (isEdit && isLoading) return <Loading />

    const labelClass = "flex items-center gap-1 text-base font-bold text-ink-900";
    const required = <span className="text-[#E5533D]">*</span>;
    const errorClass = "mt-1.5 text-sm text-[#E5533D]";

    return (
        <main className="mx-auto w-[90%] max-w-[1440px] pb-50 pt-43">
            <section className="border-b border-ink-900 pb-14">
                <h1 className="mt-3 text-5xl font-bold leading-[1.3] text-ink-900">{isEdit ? "글 수정" : "글쓰기"}</h1>
            </section>

            <form onSubmit={handleSubmit(onSubmit, handleInvalid)} className="mt-14.5 flex flex-col gap-7.25 rounded-[20px] bg-white p-10">
                {/* 주제 */}
                <div ref={categoryRef}>
                    <p className={labelClass}>주제 {required}</p>
                    <input type="hidden" {...register("post_category", { required: true })} />
                    <div className="mt-2.75 flex flex-wrap items-center gap-2.25">
                        {PostWritableCategories.map((category) => {
                            const isActive = selectedCategory === category;
                            return (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() => setValue("post_category", category, { shouldValidate: true })}
                                    className={`rounded-full px-4.5 py-2.5 text-base ${
                                        isActive
                                            ? "bg-main-dark font-bold text-white"
                                            : "border border-line bg-white font-medium text-ink-500"
                                    }`}
                                >
                                    {PostCategoryLabel[category]}
                                </button>
                            );
                        })}
                    </div>
                    {errors?.post_category && <p className={errorClass}>주제를 선택해 주세요.</p>}
                </div>

                {/* 제목 */}
                <label className="block">
                    <p className={labelClass}>제목 {required}</p>
                    <input
                        type="text"
                        placeholder="제목을 입력하세요."
                        maxLength={MAX_TITLE}
                        {...register("post_title", { required: true, validate: (v) => v.trim().length > 0 })}
                        className="mt-2.75 w-full rounded-xl border border-[#CFE9E4] bg-white px-4.5 py-3.5 text-[17px] text-ink-900 placeholder:text-[#9AA4B2] focus:border-sub focus:outline-none"
                    />
                    {errors?.post_title && <p className={errorClass}>제목을 입력해 주세요.</p>}
                </label>

                {/* 내용 (서식 버튼이 있어서 label 대신 div) */}
                <div ref={contentRef}>
                    <p className={labelClass}>내용 {required}</p>
                    <div className="mt-2.75 flex min-h-106.5 flex-col overflow-hidden rounded-xl border border-[#CFE9E4] bg-white focus-within:border-sub">
                        <PostEditorToolbar
                            onBold={handleBold}
                            onItalic={handleItalic}
                            onUnderline={handleUnderline}
                            onList={handleList}
                            onLink={handleLink}
                            onImage={handleImageClick}
                        />
                        <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                        {savedDraft && <DraftRestoreModal onContinue={handleDraftContinue} onNew={handleDraftNew} />}
                        {editTarget && (
                            <PostImageEditModal imageSrc={editTarget.preview} onApply={handleImageEditApply} onClose={closeImageEdit} />
                        )}
                        <div className="relative flex-1">
                            {isEmpty && (
                                <p className="pointer-events-none absolute left-5 top-5 text-lg text-[#9AA4B2]">내용을 입력하세요.</p>
                            )}
                            <EditorContent editor={editor} />
                        </div>
                        <p className="pb-3.5 pr-4.5 text-right text-base text-ink-300">
                            사진 {imageUrls.length} / {MAX_IMAGES}장
                            {isUploading && ` · ${uploadingCount}장 올리는 중...`}
                            {"  ·  "}
                            <span className={textLength > MAX_CONTENT ? "text-[#E5533D]" : ""}>{textLength.toLocaleString()}</span> / {MAX_CONTENT.toLocaleString()}자
                        </p>
                    </div>
                    {contentError && <p className={errorClass}>내용을 입력해 주세요.</p>}
                </div>

                {/* 취소 / 등록 */}
                <div className="flex items-center justify-end gap-2.75">
                    <button
                        type="button"
                        onClick={handleCancelClick}
                        className="rounded-full border border-line bg-white px-5 py-3 text-base font-semibold text-ink-700 shadow-[0px_4px_14px_0px_rgba(11,27,51,0.05)]"
                    >
                        취소
                    </button>
                    <button
                        type="submit"
                        disabled={isSubmitting || saveMutation.isPending || isUploading}
                        className="rounded-full bg-main-dark px-5 py-3 text-base font-bold text-white disabled:opacity-40"
                    >
                        {isEdit ? "수정하기" : "등록하기"}
                    </button>
                </div>
            </form>
        </main>
    );
}
