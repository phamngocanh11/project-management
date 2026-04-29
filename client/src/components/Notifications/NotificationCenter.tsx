"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, X, Wifi, WifiOff } from "lucide-react";
import { useSocket } from "../../hooks/useSocket";

interface Notification {
  id: string;
  type:
    | "task-assigned"
    | "task-updated"
    | "comment"
    | "mention"
    | "workspace-added"
    | "project-added"
    | "member-added"
    | "status-changed";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  avatar?: string;
  link?: string;
}

export const NotificationCenter: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: "1",
      type: "task-assigned",
      title: "Task Assigned",
      message: 'John assigned "API authentication" to you',
      timestamp: new Date(Date.now() - 5 * 60000),
      read: false,
      link: "/tasks/t1",
    },
    {
      id: "2",
      type: "mention",
      title: "You were mentioned",
      message: 'Jane mentioned you in "Design system documentation"',
      timestamp: new Date(Date.now() - 15 * 60000),
      read: false,
      link: "/tasks/t2",
    },
    {
      id: "3",
      type: "comment",
      title: "New Comment",
      message: 'Jane commented on "Design system documentation"',
      timestamp: new Date(Date.now() - 30 * 60000),
      read: false,
      link: "/tasks/t2",
    },
    {
      id: "4",
      type: "workspace-added",
      title: "Added to Workspace",
      message: 'You have been added to "Design Team" workspace',
      timestamp: new Date(Date.now() - 1 * 3600000),
      read: true,
      link: "/workspaces/w1",
    },
    {
      id: "5",
      type: "project-added",
      title: "Added to Project",
      message: 'You have been added to "Mobile App Design" project',
      timestamp: new Date(Date.now() - 2 * 3600000),
      read: true,
      link: "/projects/p1",
    },
    {
      id: "6",
      type: "status-changed",
      title: "Task Status Changed",
      message: '"Database migration" marked as completed by John',
      timestamp: new Date(Date.now() - 3 * 3600000),
      read: true,
      link: "/tasks/t3",
    },
  ]);

  // Handle realtime notifications
  const handleRealtimeNotification = useCallback((payload: any) => {
    const newNotification: Notification = {
      id: `notif-${Date.now()}`,
      type: payload.type,
      title: getNotificationTitle(payload.type),
      message: payload.message,
      timestamp: new Date(payload.timestamp),
      read: false,
      link: payload.link,
    };

    setNotifications((prev) => [newNotification, ...prev]);

    // Show browser notification if permission granted
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(newNotification.title, {
        body: newNotification.message,
        icon: "/logo.png",
      });
    }
  }, []);

  // Initialize WebSocket connection
  const socket = useSocket();
  const isConnected = socket.isConnected();
  const connectionStatus = isConnected ? "connected" : "disconnected";

  useEffect(() => {
    socket.onNotification(handleRealtimeNotification);
    return () => {
      socket.removeAllListeners();
    };
  }, [socket, handleRealtimeNotification]);

  // Request notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  const getNotificationTitle = (type: Notification["type"]) => {
    switch (type) {
      case "task-assigned":
        return "Task Assigned";
      case "task-updated":
        return "Task Updated";
      case "comment":
        return "New Comment";
      case "mention":
        return "You were mentioned";
      case "workspace-added":
        return "Added to Workspace";
      case "project-added":
        return "Added to Project";
      case "member-added":
        return "New Member";
      case "status-changed":
        return "Status Changed";
      default:
        return "Notification";
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleRemove = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleNotificationClick = (notification: Notification) => {
    handleMarkAsRead(notification.id);
    if (notification.link) {
      navigate(notification.link);
      setIsOpen(false);
    }
  };

  const getTypeColor = (type: Notification["type"]) => {
    switch (type) {
      case "task-assigned":
        return "bg-primary/10 text-primary";
      case "task-updated":
        return "bg-accent/10 text-accent";
      case "comment":
        return "bg-success/10 text-success";
      case "mention":
        return "bg-warning/10 text-warning";
      case "workspace-added":
        return "bg-purple-500/10 text-purple-400";
      case "project-added":
        return "bg-blue-500/10 text-blue-400";
      case "member-added":
        return "bg-green-500/10 text-green-400";
      case "status-changed":
        return "bg-orange-500/10 text-orange-400";
      default:
        return "bg-gray-500/10 text-gray-400";
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-surface rounded-lg transition-colors group"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-5 h-5 bg-error rounded-full text-xs flex items-center justify-center text-background font-bold animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-surface border border-border rounded-lg shadow-lg z-50">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">Notifications</h3>
              {/* Connection Status Indicator */}
              <span
                className="flex items-center gap-1 text-xs"
                title={`WebSocket: ${connectionStatus}`}
              >
                {isConnected ? (
                  <Wifi size={14} className="text-success animate-pulse" />
                ) : (
                  <WifiOff size={14} className="text-error" />
                )}
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-xs text-primary hover:text-primary-light"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-border">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-600 dark:text-gray-400">
                <Bell size={32} className="mx-auto mb-2 opacity-50" />
                <p>No notifications</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => {
                    handleMarkAsRead(notification.id);
                    handleNotificationClick(notification);
                  }}
                  className={`p-4 hover:bg-surface-light/50 transition-colors cursor-pointer ${
                    !notification.read ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                        !notification.read ? "bg-primary" : "bg-transparent"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">
                        {notification.title}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                        {notification.timestamp.toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemove(notification.id);
                      }}
                      className="p-1 hover:bg-error/10 text-gray-600 dark:text-gray-400 hover:text-error rounded transition-colors shrink-0"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
      )}
    </div>
  );
};
