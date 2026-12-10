import ModalShell from "./ModalShell";
import { NOTICE_ORDER, NOTICE_TITLE, type Notice } from "../../_lib/reportExport";

type Props = {
    notices: Notice[];
    busy?: boolean;          // 분석 취소 처리 중 (버튼을 잠근다)
    onCancel: () => void;    // 분석 취소: 이 검토 결과를 보지 않고 업로드 화면 처음 상태로
    onReupload: () => void;  // 보완해서 다시 올리기: 업로드 화면으로 (상권 연결 선택 유지)
    onView: () => void;      // 결과와 보완할 점 보기: 모달 닫기
};

const MAX_LINES = 4; // 요약은 최대 4줄, 넘으면 마지막 줄을 "외 n가지"로

// 검토가 막 끝난 직후, 안내가 1건 이상일 때 결과 화면 위에 한 번 뜨는 모달
// 배경을 눌러도·ESC로도 닫히지 않고(onClose 없음) X 버튼도 없다
export default function NoticeModal({ notices, busy = false, onCancel, onReupload, onView }: Props) {
    // 유형별 건수 (백엔드 순서 그대로)
    const groups = NOTICE_ORDER.map((type) => ({ type, count: notices.filter((n) => n.type === type).length })).filter((g) => g.count > 0);
    const overflow = groups.length > MAX_LINES;
    const lines = overflow ? groups.slice(0, MAX_LINES - 1) : groups;
    const rest = groups.length - lines.length;

    const outlineBtn =
        "h-[50px] px-[20px] rounded-full border border-[#13284a] bg-white text-[16px] font-bold text-[#13284a] cursor-pointer transition-colors hover:bg-[#f1f5fb] disabled:opacity-50 disabled:cursor-not-allowed";
    const primaryBtn =
        "h-[50px] px-[20px] rounded-full bg-[#13284a] text-[16px] font-bold text-white cursor-pointer transition-colors hover:bg-[#1d3a66] disabled:opacity-50 disabled:cursor-not-allowed";
    const textBtn =
        "h-[50px] px-[8px] text-[16px] font-semibold text-[#6b6b6b] cursor-pointer transition-colors hover:text-[#111] disabled:opacity-50 disabled:cursor-not-allowed";

    return (
        <ModalShell>
            <div className="w-[640px] max-w-full p-[36px] rounded-[18px] bg-white shadow-[0_30px_80px_rgba(7,16,31,0.3)]">
                <p className="text-[26px] font-bold leading-[1.5] text-[#111]">보완하면 좋은 내용이 있어요</p>
                <p className="mt-[12px] text-[16px] leading-[1.5] text-[#2b2b2b] break-keep">
                    검토는 끝났어요. 기획서에서 보완하면 좋은 부분을 {notices.length}가지 찾았어요.
                </p>

                <ul className="mt-[18px] flex flex-col gap-[8px] rounded-[12px] bg-[#f7f9fc] p-[18px]">
                    {lines.map((g) => (
                        <li key={g.type} className="text-[15px] leading-[1.55] text-[#2b2b2b]">
                            {NOTICE_TITLE[g.type]} {g.count}개
                        </li>
                    ))}
                    {overflow && <li className="text-[15px] leading-[1.55] text-[#6b6b6b]">외 {rest}가지</li>}
                </ul>

                <p className="mt-[14px] text-[14px] leading-[1.55] text-[#6b6b6b] break-keep">
                    &apos;결과와 보완할 점 보기&apos;를 누르면 점수와 함께, 어느 부분을 보완하면 좋은지 오른쪽 결과 화면에서 확인할 수 있어요.
                </p>

                {/* 세 버튼이 한 줄에 안 들어가면 오른쪽 두 버튼이 윗줄, 분석 취소가 아랫줄 왼쪽으로 내려간다 */}
                <div className="mt-[30px] flex flex-wrap-reverse items-center justify-between gap-x-[12px] gap-y-[12px]">
                    <button type="button" onClick={onCancel} disabled={busy} className={textBtn}>
                        분석 취소
                    </button>
                    <div className="ml-auto flex items-center gap-[12px]">
                        <button type="button" onClick={onReupload} disabled={busy} className={outlineBtn}>
                            보완해서 다시 올리기
                        </button>
                        <button type="button" onClick={onView} disabled={busy} className={primaryBtn}>
                            결과와 보완할 점 보기
                        </button>
                    </div>
                </div>
            </div>
        </ModalShell>
    );
}
