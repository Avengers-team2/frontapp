import { ApiResponseDTO } from "@/types/common/common.type";
import { User } from "@/types/user";

// 회원정보 수정 요청 (PUT /users/{user_id}, 보낸 값만 수정됨)
// TODO: user 담당자가 api/user/user.api.ts에 같은 함수를 만들면 그걸로 교체
export interface ProfileUpdateRequest {
    user_nickname?: string;
    user_business_status?: string;
    user_interest_region?: string | null;
    user_interest_industry?: string | null;
    user_profile?: string; // 프로필 사진 주소 (기본 이미지로 되돌릴 때 "/users/default.jpg")
}

// 회원정보 수정 — 로그인한 본인만 가능
export const updateProfileApi = async (userId: number, body: ProfileUpdateRequest): Promise<ApiResponseDTO<User>> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
    });

    if (!response.ok) throw new Error("회원정보를 저장하지 못했습니다.");
    const datas: ApiResponseDTO<User> = await response.json();
    return datas;
};

// 프로필 사진 변경 (PUT /users/{user_id}/profile) — S3에 올리고 users.user_profile에 주소 저장, 로그인한 본인만 가능
export const updateProfileImageApi = async (userId: number, file: File): Promise<ApiResponseDTO<User>> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "profile");

    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users/${userId}/profile`, {
        method: "PUT",
        credentials: "include",
        body: formData,
    });

    if (!response.ok) throw new Error("프로필 사진을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.");
    const datas: ApiResponseDTO<User> = await response.json();
    return datas;
};

// 실패하면 백엔드가 보낸 안내 문구(detail)로 에러 만들기
const throwWithDetail = async (response: Response, fallback: string): Promise<never> => {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.detail === "string" ? body.detail : fallback);
};

// 탈퇴 인증번호 메일 보내기 (POST /users/me/withdraw/code) — 소셜 로그인 회원용, 5분 유효
export const sendWithdrawCodeApi = async (): Promise<ApiResponseDTO> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users/me/withdraw/code`, {
        method: "POST",
        credentials: "include",
    });

    if (!response.ok) await throwWithDetail(response, "인증번호를 보내지 못했어요. 잠시 후 다시 시도해 주세요.");
    const datas: ApiResponseDTO = await response.json();
    return datas;
};

// 본인 확인 후 탈퇴 (POST /users/me/withdraw) — 일반 회원은 password, 소셜 회원은 메일로 받은 code
export const withdrawWithCheckApi = async (body: { password?: string; code?: string }): Promise<ApiResponseDTO> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users/me/withdraw`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    if (!response.ok) await throwWithDetail(response, "회원 탈퇴에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    const datas: ApiResponseDTO = await response.json();
    return datas;
};

// 비밀번호 변경 (PUT /users/me/password) — 백엔드가 현재 비밀번호를 확인
export const changePasswordApi = async (currentPassword: string, newPassword: string): Promise<ApiResponseDTO> => {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/users/me/password`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });

    if (!response.ok) await throwWithDetail(response, "비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.");
    const datas: ApiResponseDTO = await response.json();
    return datas;
};
