"use client"

import { Fragment, ReactNode, useEffect, useState } from "react";

interface ResetOnLeaveProps {
    children: ReactNode;
}

// 이 안의 화면은 다른 페이지로 나갔다 오면 처음 상태로 다시 그려짐
// next.config 의 cacheComponents 가 떠난 페이지를 숨겨서(Activity) 입력값이 그대로 남는 걸 막음
// 1) 페이지를 떠나 숨겨질 때 effect 정리 함수가 실행됨
// 2) 거기서 key 를 바꾸면 숨겨진 동안 화면이 새로 만들어짐 → 돌아왔을 때 처음 상태
export default function ResetOnLeave({children}: ResetOnLeaveProps) {
    const [visit, setVisit] = useState(0);

    useEffect(() => () => setVisit((v) => v + 1), []);

    return <Fragment key={visit}>{children}</Fragment>;
}
