// 작성 중인 내용 임시 저장 (상권분석 입력 · 게시글 글쓰기)
// 브라우저 localStorage 에 사용자별로 저장 → 탭을 닫아도 남고, 로그아웃하면 지움
// 키 모양: startfit-draft:{이름}:{user_id}  (예: startfit-draft:post:12)

const PREFIX = "startfit-draft";

export type DraftName = "analysis" | "post";

const draftKey = (name: DraftName, userId: number) => `${PREFIX}:${name}:${userId}`;

// 저장된 내용 꺼내기 (없거나 깨졌으면 null)
export const loadDraft = <T>(name: DraftName, userId: number): T | null => {
    try {
        const saved = localStorage.getItem(draftKey(name, userId));
        return saved ? (JSON.parse(saved) as T) : null;
    } catch {
        return null;
    }
};

// 작성 중인 내용 저장
export const saveDraft = (name: DraftName, userId: number, data: unknown) => {
    try {
        localStorage.setItem(draftKey(name, userId), JSON.stringify(data));
    } catch {
        // 저장소를 못 써도 작성에는 영향 없음
    }
};

// 작성 중인 내용 지우기 (등록 완료 / 새로 작성)
export const removeDraft = (name: DraftName, userId: number) => {
    try {
        localStorage.removeItem(draftKey(name, userId));
    } catch {
        // 무시
    }
};

// 한 사용자의 작성 중인 내용 전부 지우기 (로그아웃 · 탈퇴)
export const clearUserDrafts = (userId: number) => {
    try {
        Object.keys(localStorage)
            .filter((key) => key.startsWith(`${PREFIX}:`) && key.endsWith(`:${userId}`))
            .forEach((key) => localStorage.removeItem(key));
    } catch {
        // 무시
    }
};
