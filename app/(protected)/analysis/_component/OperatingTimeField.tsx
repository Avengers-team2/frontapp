import { FieldMessage } from "@/components/form/FormMotion";
import { OPERATING_DAYS, OPERATING_TIMES } from "./analysis.data";
import ChipGroup from "./ChipGroup";

// 버튼 안에 시간 범위를 함께 보여 준다. 값(서버에 보내는 글자)은 그대로 "새벽" 등이다.
const TIME_LABELS: Record<string, string> = {
    새벽: "새벽 (00~06시)",
    오전: "오전 (06~11시)",
    오후: "오후 (11~17시)",
    저녁: "저녁 (17~24시)",
};

type TimeValue = {
    operatingTimes: string[];
    operatingDays: string[];
};
type TimeField = "time" | "days";
type OperatingTimeFieldProps = {
    value: TimeValue;
    onChange: (patch: Partial<TimeValue>) => void;
    fieldId: (name: string) => string;
    shake: (name: TimeField) => string;
    errorOf: (name: TimeField) => boolean;
    messageOf: (name: TimeField) => string | null | undefined;
};

export default function OperatingTimeField({ value, onChange, fieldId, shake, errorOf, messageOf }: OperatingTimeFieldProps) {
    return (
        <div>
            <div id={fieldId("time")}>
                <p className="mb-3 text-[15px] font-semibold text-ink-800">
                    영업 시간대 <span className="ml-1 text-[13px] font-normal text-ink-300">복수 선택</span>
                </p>
                <div className={shake("time")}>
                    <ChipGroup
                        multiple
                        allLabel="전체"
                        options={OPERATING_TIMES}
                        labels={TIME_LABELS}
                        value={value.operatingTimes}
                        invalid={errorOf("time")}
                        onChange={(next) => onChange({ operatingTimes: next })}
                    />
                </div>
                <FieldMessage message={messageOf("time")} />
            </div>

            <div id={fieldId("days")} className="mt-8">
                <p className="mb-3 text-[15px] font-semibold text-ink-800">
                    영업 요일 <span className="ml-1 text-[13px] font-normal text-ink-300">복수 선택</span>
                </p>
                <div className={shake("days")}>
                    <ChipGroup
                        multiple
                        allLabel="전체"
                        options={OPERATING_DAYS}
                        value={value.operatingDays}
                        invalid={errorOf("days")}
                        onChange={(next) => onChange({ operatingDays: next })}
                    />
                </div>
                <FieldMessage message={messageOf("days")} />
            </div>
        </div>
    );
}
