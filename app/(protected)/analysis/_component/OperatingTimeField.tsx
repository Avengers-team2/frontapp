import { FieldMessage } from "@/components/form/FormMotion";
import { OPERATING_DAYS, OPERATING_TIMES } from "./analysis.data";
import ChipGroup from "./ChipGroup";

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

const UNDECIDED = "미정";

function pickDays(prev: string[], next: string[]) {
    const added = next.filter((d) => !prev.includes(d));
    if (added.includes(UNDECIDED)) return [UNDECIDED];
    return added.length > 0 ? next.filter((d) => d !== UNDECIDED) : next;
}

export default function OperatingTimeField({ value, onChange, fieldId, shake, errorOf, messageOf }: OperatingTimeFieldProps) {
    const timeInvalid = errorOf("time");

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
                        value={value.operatingTimes}
                        invalid={timeInvalid}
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
                        allExclude={[UNDECIDED]}
                        options={OPERATING_DAYS}
                        value={value.operatingDays}
                        invalid={errorOf("days")}
                        onChange={(next) => onChange({ operatingDays: pickDays(value.operatingDays, next) })}
                    />
                </div>
                <FieldMessage message={messageOf("days")} />
            </div>
        </div>
    );
}
