import { ApiResponseDTO } from "@/types/common/common.type";

// 알림 한 줄 (GET /notifications 의 data.items)
export type NotificationKind = "COMMENT" | "REPLY" | "LIKE" | "SUPPORT_NEW";

export interface NotificationItem {
    notificationId: number;
    kind: NotificationKind;
    postId: number; // 지원사업 알림(SUPPORT_NEW)이면 분석 번호(input_id)
    postTitle: string;
    count: number;
    isRead: boolean;
}

export interface NotificationListData {
    items: NotificationItem[]; // 최신순
    unreadCount: number; // 벨의 빨간 숫자
}

const BASE_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/notifications`;

// 알림 목록 (GET /notifications)
export const getNotificationsApi = async (): Promise<ApiResponseDTO<NotificationListData>> => {
    const response = await fetch(BASE_URL, {
        credentials: "include"
    });

    if (!response.ok) throw new Error("getNotificationsApi fetching Error");
    const datas: ApiResponseDTO<NotificationListData> = await response.json();
    return datas;
};

// 알림 하나 읽음 처리 (POST /notifications/{notificationId}/read)
export const readNotificationApi = async (notificationId: number): Promise<void> => {
    const response = await fetch(`${BASE_URL}/${notificationId}/read`, {
        method: "POST",
        credentials: "include"
    });

    if (!response.ok) throw new Error("readNotificationApi fetching Error");
};

// 모두 읽음 (POST /notifications/read-all)
export const readAllNotificationsApi = async (): Promise<void> => {
    const response = await fetch(`${BASE_URL}/read-all`, {
        method: "POST",
        credentials: "include"
    });

    if (!response.ok) throw new Error("readAllNotificationsApi fetching Error");
};

// 알림 삭제 (DELETE /notifications/{notificationId})
export const deleteNotificationApi = async (notificationId: number): Promise<void> => {
    const response = await fetch(`${BASE_URL}/${notificationId}`, {
        method: "DELETE",
        credentials: "include"
    });

    if (!response.ok) throw new Error("deleteNotificationApi fetching Error");
};
