"use client";

import "@/keyframes/form-motion.keyframe.css";
import { AreaSearchItem, getAreasWithData } from "@/api/analysis/analysis.api";
import HighlightText from "./HighlightText";
import SearchSelect from "./SearchSelect";

// 예측 데이터가 있는 상권 전체 목록을 한 번만 받아 두고, 검색어로 거른다. 목록에 없는 상권은 고를 수 없다.
let areaListCache: Promise<AreaSearchItem[]> | null = null;
const loadAreaList = () => {
    areaListCache ??= getAreasWithData().catch((e) => {
        areaListCache = null; // 실패하면 다음에 다시 받는다
        throw e;
    });
    return areaListCache;
};
const rank = (a: AreaSearchItem, k: string) => {
    if (a.name.startsWith(k)) return 0;
    if (a.name.includes(k)) return 1;
    if (a.dong.includes(k)) return 2;
    return 3;
};
const searchSalesAreas = async (keyword: string) => {
    const k = keyword.trim();
    if (!k) return [];
    const all = await loadAreaList();
    return all
        .filter((a) => `${a.name} ${a.gu} ${a.dong}`.includes(k))
        .sort((a, b) => rank(a, k) - rank(b, k) || a.name.localeCompare(b.name, "ko"))
        .slice(0, 100);
};
type AreaSearchProps = {
    areaName: string;
    selected: boolean;
    invalid?: boolean;
    openRequest?: { text: string } | null;
    onSelect: (area: AreaSearchItem) => void;
    onClear: () => void;
};

const withRo = (word: string) => {
    const code = word.charCodeAt(word.length - 1) - 0xac00;
    if (code < 0 || code > 11171) return "(으)로";
    const final = code % 28;
    return final === 0 || final === 8 ? "로" : "으로";
};

export default function AreaSearch({ areaName, selected, invalid, openRequest, onSelect, onClear }: AreaSearchProps) {
    return (
        <div>
            <SearchSelect<AreaSearchItem>
                placeholder="주소를 검색해 주세요."
                invalid={invalid}
                defaultKeyword={areaName}
                openRequest={openRequest}
                search={searchSalesAreas}
                getKey={(a) => a.code}
                getLabel={(a) => a.name}
                onSelect={onSelect}
                onKeywordChange={() => selected && onClear()}
                renderItem={(a, keyword) => (
                    <div className="flex items-center justify-between text-[17px]">
                        <span className="text-ink-600">
                            <HighlightText text={a.name} keyword={keyword} />
                        </span>
                        <span className="text-[15px] text-ink-300">
                            {a.gu}
                        </span>
                    </div>
                )}
                renderEmpty={(keyword) => (
                    <>
                        <p className="text-[17px] font-semibold text-ink-800">&lsquo;{keyword}&rsquo;와 맞는 상권이 없습니다</p>
                        <p className="mt-1 text-[15px] text-ink-400">
                            동 이름이나 역 이름으로 검색해 보세요. 서울시 상권분석서비스에 등록된 상권만 분석할 수 있습니다.
                        </p>
                    </>
                )}
            />
            {/* 상권을 고르면 선택 줄이 펼쳐지며 왼쪽에서 미끄러져 채워진다 (다른 상권을 고르면 다시 미끄러진다) */}
            <div
                className={`grid transition-[grid-template-rows] duration-450 ease-[cubic-bezier(0.3,1,0.4,1)] motion-reduce:transition-none ${
                    selected ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
            >
                <div className="min-h-0 overflow-hidden">
                    <p
                        key={areaName}
                        className="mt-3 flex items-center gap-2 text-[18px] font-semibold text-sub-700 animate-[form-slide-in_0.45s_cubic-bezier(0.3,1.3,0.5,1)_backwards] motion-reduce:animate-none"
                    >
                        ✓ {areaName}{withRo(areaName)} 분석합니다
                    </p>
                </div>
            </div>
        </div>
    );
}
