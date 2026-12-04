import { SanctionState } from "@/types/admin/admin.type";
import { BadgeTone, formatDate } from "../../../_component/AdminUi";

// 경고 몇 회마다 정지 단계가 올라가는지 (백엔드 user_sanction_util 과 같게)
export const WARNINGS_PER_LEVEL = 3;

// 단계별 정지 기간 (4단계부터 영구정지)
const LEVEL_LABEL: Record<number, string> = { 1: "7일", 2: "30일", 3: "1년" };

// 제재 상태 -> 뱃지 (영구정지 / 정지 중 / 경고 N회 / 정상)
export function sanctionBadge(state: SanctionState): { tone: BadgeTone; label: string } {
    if (state.is_permanent) return { tone: "red", label: "영구정지" };
    if (state.is_suspended) return { tone: "red", label: `정지 ~${formatDate(state.suspended_until)}` };
    if (state.warning_count > 0) return { tone: "yellow", label: `경고 ${state.warning_count}회` };
    return { tone: "gray", label: "정상" };
}

// 단계 -> 글자 (0단계면 "-")
export function levelText(level: number) {
    if (level <= 0) return "-";
    if (level >= 4) return `${level}단계 (영구정지)`;
    return `${level}단계 (${LEVEL_LABEL[level]} 정지)`;
}

// 다음 정지까지 남은 경고 수
export function warningsUntilNext(warningCount: number) {
    return WARNINGS_PER_LEVEL - (warningCount % WARNINGS_PER_LEVEL);
}
