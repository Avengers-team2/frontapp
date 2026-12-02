import { Suspense } from "react";
import NoticeDetailContainer from "../../_component/NoticeDetailContainer";
import Loading from "@/components/common/Loading";

interface Params {
    params: Promise<{id: string}>
}

// 공지 상세 페이지 (/posts/notice/{id})
// params는 여기서 await 하지 않고 Suspense 안쪽 컴포넌트로 넘긴다 (cacheComponents Blocking Route 방지)
export default function page({params}: Params) {
    return (
        <Suspense fallback={<Loading />}>
            <NoticeDetailContainer params={params} />
        </Suspense>
    );
}
