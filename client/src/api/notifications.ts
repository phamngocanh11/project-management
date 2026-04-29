import client from "./client";
import type { Notification } from "../components/Notifications/NotificationBell";
import { unwrapApiResponse } from "./response";

interface NotificationResponse {
  success: boolean;
  data: any;
  error?: string;
}

export const notificationAPI = {
  // Get all notifications
  getAll: async (unreadOnly = false): Promise<Notification[]> => {
    try {
      const { data } = await client.get<NotificationResponse>(
        `/api/notifications?unreadOnly=${unreadOnly}`
      );
      const rawNotifications = unwrapApiResponse<any[]>(data, []);

      // Transform backend data to frontend format
      return (rawNotifications || []).map((n: any) => ({
        id: n._id?.toString ? n._id.toString() : String(n._id || n.id),
        type: mapNotificationType(n.type),
        title: getNotificationTitle(n.type),
        message: n.message,
        read: n.isRead,
        createdAt: n.createdTime,
        actionUrl: getActionUrl(
          n.entityType,
          n.entityId?.toString ? n.entityId.toString() : String(n.entityId)
        ),
      }));
    } catch (error) {
      throw error;
    }
  },

  // Mark as read
  markAsRead: async (id: string): Promise<void> => {
    await client.put(`/api/notifications/${id}/read`);
  },

  // Mark all as read
  markAllAsRead: async (): Promise<void> => {
    await client.put("/api/notifications/read-all");
  },

  // Delete notification
  delete: async (id: string): Promise<void> => {
    await client.delete(`/api/notifications/${id}`);
  },

  // Clear all
  clearAll: async (): Promise<void> => {
    await client.delete("/api/notifications");
  },
};

// Helper functions
function mapNotificationType(backendType: string): Notification["type"] {
  const typeMap: Record<string, Notification["type"]> = {
    ASSIGN_TASK: "task",
    MENTION_COMMENT: "mention",
    STATUS_CHANGE: "task",
    GENERAL: "system",
  };
  return typeMap[backendType] || "system";
}

function getNotificationTitle(type: string): string {
  const titleMap: Record<string, string> = {
    ASSIGN_TASK: "Task assigned to you",
    MENTION_COMMENT: "You were mentioned",
    STATUS_CHANGE: "Task status changed",
    GENERAL: "Notification",
  };
  return titleMap[type] || "Notification";
}

function getActionUrl(entityType: string, entityId: string): string {
  if (entityType === "TASK") {
    // Task notifications redirect to dashboard instead of task detail page
    return `/dashboard`;
  } else if (entityType === "PROJECT") {
    return `/projects/${entityId}`;
  }
  return "/dashboard";
}