import { Suspense } from "react";
import NoticeEditContainer from "../../_component/NoticeEditContainer";

// 관리자 화면은 로그인 확인 후에 본문을 그려서 Instant 검사 대상에서 뺀다
export const instant = false;

interface Params {
    params: Promise<{ id: string }>;
}

// 관리자 · 공지 수정
// params는 여기서 await 하지 않고 Suspense 안쪽 컴포넌트로 넘긴다 (cacheComponents Blocking Route 방지)
export default function page({ params }: Params) {
    return (
        <Suspense fallback={<p className="text-sm text-[#6B7280]">불러오는 중...</p>}>
            <NoticeEditContainer params={params} />
        </Suspense>
    );
}
