import type { AnalysisRunResult } from "@/types/analysis";

export type AreaSearchItem = {
    code: string;
    name: string;
    gu: string;
    dong: string;
    center_lat?: number | null;
    center_lng?: number | null;
    has_sales_data?: boolean | null; // false 면 예측 데이터가 없는 상권이라 분석 결과 대신 안내가 나온다. null 이면 서버가 아직 모름
};

// 업종 상태: analyzed 예측 데이터 있음 (선택 가능) / noRecord 이 상권엔 예측 데이터 없음 (선택 불가)
export type IndustryStatus = "analyzed" | "noRecord";

export type AreaIndustryItem = {
    industryCode: string; // 업종 소분류 코드 (예: "CS300009"). 분석 요청에 이 값을 보낸다
    industryName: string | null; // "도소매업 > 식료품 > 청과상" 형식. 코드와 같으면 이름이 없는 것
    status: IndustryStatus;
    // 이 업종에 연결된 우리 업종. small 이 null 이면 중분류 전체
    frontIndustries: { large: string; mid: string; small: string | null }[];
};

export type BrandSearchItem = {
    id: string;
    name: string;
    category: string;
    aliasOf?: string;
    disclosureUrl?: string;
};

// 분석 조건 저장 본문. 키 이름과 값은 명세 예시와 글자 그대로 같아야 한다.
export type AnalysisInputCreateRequest = {
    "상권_코드": number; // 정수
    "업종_소분류": string; // 예: "CS300009"
    "영업_요일": string[]; // 빈 배열 = 미정 (7일 전체로 계산)
    "운영_시간대": string[]; // 빈 배열 = 4구간 전체
    "타깃_성별": string; // "남성" | "여성" | "상관없음"
    "타깃_연령대": string[] | "상관없음"; // "청년" | "중년" | "장년" 목록, 또는 "상관없음"
    "예산_최소": number; // 만원. 계산에는 쓰지 않는다
    "예산_최대": number; // 만원. 계산에는 쓰지 않는다
    "매장_규모": string; // "소" | "중" | "대" | "" (고르지 않음). 계산에는 쓰지 않는다
    "분석_목적": string; // 계산에는 쓰지 않는다
};

type BrandResponse = {
    id: string;
    name: string;
    category: string;
    alias_of: string | null;
    disclosure_url: string | null;
};

export type KakaoPoint = { lat: number; lng: number };

export type AreaLocateItem = {
    code: string;
    name: string;
    type_name: string;
    gu: string;
    dong: string;
    area_m2: number;
    center_lat: number;
    center_lng: number;
    distance_m?: number; // locate 응답에만 있다
    // [폴리곤][고리][점] — 고리의 첫 번째가 바깥 경계, 나머지는 구멍
    kakao_polygons: KakaoPoint[][][];
};

export type AreaLocateResult = {
    matched: "inside" | "nearby" | "none";
    items: AreaLocateItem[];
};

export class ApiError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    if (!BASE_URL) throw new ApiError(0, "NEXT_PUBLIC_BACKEND_URL 이 설정되지 않았습니다.");
    const res = await fetch(`${BASE_URL}${path}`, init);
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, body?.detail ?? body?.message ?? "요청에 실패했습니다.");
    return body.data as T;
}

export async function searchAreas(keyword: string): Promise<AreaSearchItem[]> {
    return request<AreaSearchItem[]>(`/analyses/areas?keyword=${encodeURIComponent(keyword)}`);
}

// 예측 데이터가 있는 상권 전체 목록 (입력 화면 드롭다운용). 이 목록에 없는 상권은 고를 수 없다.
export async function getAreasWithData(): Promise<AreaSearchItem[]> {
    return request<AreaSearchItem[]>("/analyses/areas/with-data");
}

// 분석 결과 저장 (로그인 필요). 실행한 뒤에만 가능하다.
export async function saveAnalysis(inputId: string | number): Promise<void> {
    await request<unknown>(`/analyses/${encodeURIComponent(String(inputId))}/save`, {
        method: "POST",
        credentials: "include",
    });
}

export async function searchBrands(keyword: string): Promise<BrandSearchItem[]> {
    const brands = await request<BrandResponse[]>(`/analyses/franchises?keyword=${encodeURIComponent(keyword)}`);
    return brands.map((b) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        aliasOf: b.alias_of ?? undefined,
        disclosureUrl: b.disclosure_url ?? undefined,
    }));
}

// 분석 조건 저장. 400 존재하지 않는 상권 코드 / 422 지원하지 않는 업종 코드, 또는 요일·시간대·성별·연령대 값 오류 (detail 문구를 보여 준다)
export async function createAnalysisInput(payload: AnalysisInputCreateRequest): Promise<{ input_id: number }> {
    return request<{ input_id: number }>("/analyses", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
}

// 좌표로 상권 폴리곤 조회 (로그인 불필요)
export async function locateAreas(lat: number, lng: number): Promise<AreaLocateResult> {
    return request<AreaLocateResult>(`/analyses/areas/locate?lat=${lat}&lng=${lng}`);
}

// ── 상권 안 점포 (지도 마커 + 경쟁 현황 카드) ──
export type StoreItem = {
    id: string;
    name: string;
    branch: string | null;
    category: string | null;
    floor: string | number | null;
    address: string | null;
    lat: number;
    lng: number;
    is_franchise: boolean; // 프랜차이즈 여부는 서버가 이름 등으로 추정한 값이다
    brand: string | null;
    is_my_brand: boolean; // 사용자가 고른 프랜차이즈 브랜드와 같은 점포
};

export type StoreSummary = {
    total_store_count: number; // 상권 안 모든 업종 점포 수
    same_industry_count: number; // 선택 업종 점포 수 (일반 + 프랜차이즈)
    independent_count: number;
    franchise_count: number;
    first_floor_count: number;
    first_floor_ratio: number | null; // 0~1, 점포가 0개면 null
    same_brand_count: number | null; // brand 를 보냈을 때만 숫자
};

export type AreaStores = {
    area_code: string;
    industry_code: string;
    industry_name: string; // "도소매업 > 식료품 > 청과상" 형식
    data_month: string; // "202609"
    same_industry_stores: StoreItem[]; // 선택 업종 일반 점포
    franchise_stores: StoreItem[]; // 선택 업종 프랜차이즈 점포 (위와 겹치지 않는다)
    summary: StoreSummary;
    notice: string | null;
};

// 상권 안 점포 조회 (로그인 필요). 처음 부르는 큰 상권은 서버가 외부 API 를 불러서 3~13초 걸릴 수 있다.
// 401 로그인 필요 / 404 없는 상권 / 422 업종을 알 수 없음 / 503 점포 정보를 불러오지 못함
export async function getAreaStores(
    code: string,
    params: { industryCode: string; brand?: string | null },
): Promise<AreaStores> {
    // 소분류 코드만 보낸다 (industry_large/mid/small 은 쓰지 않는다)
    const query = new URLSearchParams({ industry_code: params.industryCode });
    if (params.brand) query.set("brand", params.brand);
    return request<AreaStores>(`/analyses/areas/${encodeURIComponent(code)}/stores?${query}`, {
        credentials: "include",
    });
}

// 상권의 업종 목록과 분석 가능 여부 (로그인 불필요). 항상 63개 항목이다.
export async function getAreaIndustries(code: string): Promise<AreaIndustryItem[]> {
    return request<AreaIndustryItem[]>(`/analyses/areas/${encodeURIComponent(code)}/industries`);
}

// 상권 코드로 폴리곤 조회. 없는 코드면 404 (ApiError.status === 404)
export async function getAreaPolygon(code: string): Promise<AreaLocateItem> {
    const data = await request<AreaLocateItem>(`/analyses/areas/${encodeURIComponent(code)}/polygon`);
    return { ...data, code: data.code ?? code };
}

// 분석 실행 (로그인 필요). 같은 조건이면 서버가 저장된 값을 돌려주므로 다시 불러도 된다.
// 404 본인 조건 아님 / 422 업종 코드 오류 (detail 문구) / 503 예측 데이터 파일 문제 → 잠시 후 다시 시도
// 그래프·표용 상세 값 (GET /analyses/{input_id}/result). /run 응답에 없을 때 따로 받는다.
export async function getAnalysisResultDetail(inputId: string | number) {
    return request<{ analysis_result_detail?: AnalysisRunResult["analysis_result_detail"] }>(
        `/analyses/${encodeURIComponent(String(inputId))}/result`,
        { credentials: "include" },
    );
}

// 추가 정보 (GET /analyses/{input_id}/insights): 분기별 실제 매출 추이 등. 로그인 필요
export async function getAnalysisInsights(inputId: string | number): Promise<{ sales_trend?: { quarter: string; sales: number; kind?: string }[] | null }> {
    return request(`/analyses/${encodeURIComponent(String(inputId))}/insights`, { credentials: "include" });
}

export async function runAnalysis(inputId: string | number): Promise<AnalysisRunResult> {
    return request<AnalysisRunResult>(`/analyses/${encodeURIComponent(String(inputId))}/run`, {
        method: "POST",
        credentials: "include",
    });
}
