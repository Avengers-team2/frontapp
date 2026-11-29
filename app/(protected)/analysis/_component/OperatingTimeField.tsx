import { FieldMessage } from "@/components/form/FormMotion";
import { HOURS, OPERATING_DAYS } from "./analysis.data";
import ChipGroup from "./ChipGroup";

type TimeValue = {
    openTime: string;
    closeTime: string;
    timeUndecided: boolean;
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

const hourOf = (time: string) => Number(time.slice(0, 2));

function describe(open: string, close: string) {
    if (open === "" || close === "" || open === close) return null;
    const start = hourOf(open);
    const end = hourOf(close);
    const nextDay = end <= start;
    const hours = (nextDay ? end + 24 : end) - start;
    return `${nextDay ? "다음날 " : ""}${close} 마감 · 총 ${hours}시간`;
}

function pickDays(prev: string[], next: string[]) {
    const added = next.filter((d) => !prev.includes(d));
    if (added.includes(UNDECIDED)) return [UNDECIDED];
    return added.length > 0 ? next.filter((d) => d !== UNDECIDED) : next;
}

export default function OperatingTimeField({ value, onChange, fieldId, shake, errorOf, messageOf }: OperatingTimeFieldProps) {
    const summary = describe(value.openTime, value.closeTime);
    const timeInvalid = errorOf("time");

    return (
        <div>
            <div id={fieldId("time")}>
                <p className="mb-3 text-[15px] font-semibold text-ink-800">영업 시간</p>
                <div className={`flex flex-wrap items-center gap-3 ${shake("time")}`}>
                    <HourSelect
                        label="영업 시작 시간"
                        value={value.openTime}
                        placeholder="시작"
                        disabled={value.timeUndecided}
                        invalid={timeInvalid}
                        onChange={(v) => onChange({ openTime: v })}
                    />
                    <span className="text-ink-300">~</span>
                    <HourSelect
                        label="영업 종료 시간"
                        value={value.closeTime}
                        placeholder="종료"
                        disabled={value.timeUndecided}
                        invalid={timeInvalid}
                        onChange={(v) => onChange({ closeTime: v })}
                    />
                    <button
                        type="button"
                        aria-pressed={value.timeUndecided}
                        onClick={() => onChange({ timeUndecided: !value.timeUndecided })}
                        className={`rounded-xl border px-5 py-2.5 text-[17px] transition-colors ${
                            value.timeUndecided
                                ? "border-main bg-main font-semibold text-white"
                                : `${timeInvalid ? "border-danger" : "border-line hover:border-main/40"} bg-white text-ink-600`
                        }`}
                    >
                        아직 미정
                    </button>
                </div>
                {summary && !value.timeUndecided && <p className="mt-3 text-[15px] text-ink-400">{summary}</p>}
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

type HourSelectProps = {
    label: string;
    value: string;
    placeholder: string;
    disabled: boolean;
    invalid: boolean;
    onChange: (v: string) => void;
};

function HourSelect({ label, value, placeholder, disabled, invalid, onChange }: HourSelectProps) {
    return (
        <select
            aria-label={label}
            aria-invalid={invalid}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            className={`h-[50px] w-[160px] cursor-pointer rounded-lg border bg-white px-4 text-[16px] font-semibold outline-none transition-colors focus:border-sub disabled:cursor-not-allowed disabled:bg-line-light disabled:text-ink-300 ${
                invalid ? "border-danger" : "border-line"
            } ${value === "" ? "text-ink-300" : "text-ink-900"}`}
        >
            <option value="" disabled>
                {placeholder}
            </option>
            {HOURS.map((h) => (
                <option key={h} value={h} className="text-ink-900">
                    {h}
                </option>
            ))}
        </select>
    );
}
