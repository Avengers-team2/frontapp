// 회원용 내 정지 상태 (백엔드 user_sanction_schema.MySanctionDTO 와 맞춤)
export interface MySanction {
    is_suspended: boolean;           // 지금 정지 중인지
    is_permanent: boolean;           // 영구정지인지
    suspended_until: string | null;  // 기간 정지 종료 일시 (영구정지·정지 아님이면 null)
    latest_reason: string | null;    // 가장 최근 경고 사유
}
