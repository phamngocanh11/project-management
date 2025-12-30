import { useState, useCallback, useEffect } from "react";
import type { Notification } from "../components/Notifications/NotificationBell";
import { notificationAPI } from "../api/notifications";
import { useSocket } from "./useSocket";

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const socket = useSocket();

  // Fetch notifications on mount
  useEffect(() => {
    console.log("🔔 useNotifications: Fetching notifications on mount");
    fetchNotifications();
  }, []);

  // Listen for real-time notifications
  useEffect(() => {
    console.log("🔌 Socket connection status:", socket.isConnected());
    
    if (!socket.isConnected()) {
      console.warn("⚠️ Socket not connected, real-time notifications disabled");
      return;
    }

    const handleNotification = (notification: Notification) => {
      console.log("🔔 New notification received via socket:", notification);
      setNotifications((prev) => [notification, ...prev]);
    };

    socket.onNotification(handleNotification);
    console.log("✅ Listening for real-time notifications");

    return () => {
      // Remove notification listener on cleanup
      socket.getSocket()?.off("notification:new", handleNotification);
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      console.log("📡 Fetching notifications from API...");
      const data = await notificationAPI.getAll();
      console.log("✅ Notifications fetched:", data.length, "items");
      setNotifications(data);
    } catch (error) {
      console.error("❌ Failed to fetch notifications:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const markAsRead = useCallback(async (id: string) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    try {
      await notificationAPI.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  }, []);

  const clearAll = useCallback(async () => {
    try {
      await notificationAPI.clearAll();
      setNotifications([]);
    } catch (error) {
      console.error("Failed to clear notifications:", error);
    }
  }, []);

  const addNotification = useCallback((notification: Omit<Notification, "id" | "createdAt">) => {
    const newNotification: Notification = {
      ...notification,
      id: `n${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [newNotification, ...prev]);
  }, []);

  return {
    notifications,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    addNotification,
    refetch: fetchNotifications,
  };
};
