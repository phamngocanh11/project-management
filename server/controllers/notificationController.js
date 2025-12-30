"use strict";

const { Notification, User } = require("../models");

// Get notifications for current user
exports.getNotifications = async (req, res) => {
  try {
    const { limit = 50, unreadOnly = false } = req.query;
    
    const query = { recipientId: req.user._id };
    if (unreadOnly === "true") {
      query.isRead = false;
    }

    const notifications = await Notification.find(query)
      .populate("actorId", "userName email firstName lastName avatarUrl")
      .populate("recipientId", "userName email firstName lastName")
      .sort({ createdTime: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch notifications",
    });
  }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientId: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: "Notification not found",
      });
    }

    res.json({
      success: true,
      data: notification,
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({
      success: false,
      error: "Failed to mark notification as read",
    });
  }
};

// Mark all notifications as read
exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipientId: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res.status(500).json({
      success: false,
      error: "Failed to mark all notifications as read",
    });
  }
};

// Delete notification
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findOneAndDelete({
      _id: id,
      recipientId: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        error: "Notification not found",
      });
    }

    res.json({
      success: true,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete notification",
    });
  }
};

// Clear all notifications
exports.clearAll = async (req, res) => {
  try {
    await Notification.deleteMany({ recipientId: req.user._id });

    res.json({
      success: true,
      message: "All notifications cleared",
    });
  } catch (error) {
    console.error("Error clearing notifications:", error);
    res.status(500).json({
      success: false,
      error: "Failed to clear notifications",
    });
  }
};

// Helper function to create notification (can be called from other controllers)
exports.createNotification = async (data) => {
  try {
    console.log("📝 Creating notification with data:", {
      type: data.type,
      recipientId: data.recipientId?.toString ? data.recipientId.toString() : String(data.recipientId),
      message: data.message?.substring(0, 50),
    });
    
    const notification = await Notification.create(data);
    console.log("✅ Notification created in DB:", notification._id);
    
    // Emit real-time notification via WebSocket
    const { emitNotification } = require("../socket");
    // Ensure recipientId is converted to string (handle both ObjectId and string)
    const recipientIdStr = data.recipientId?.toString ? data.recipientId.toString() : String(data.recipientId);
    
    const notificationPayload = {
      id: notification._id?.toString ? notification._id.toString() : String(notification._id),
      type: mapNotificationType(notification.type),
      title: getNotificationTitle(notification.type),
      message: notification.message,
      read: notification.isRead,
      createdAt: notification.createdTime,
      actionUrl: getActionUrl(notification.entityType, notification.entityId?.toString ? notification.entityId.toString() : String(notification.entityId)),
    };
    
    console.log("📤 Emitting notification to user:", recipientIdStr);
    emitNotification(recipientIdStr, notificationPayload);
    
    return notification;
  } catch (error) {
    console.error("❌ Error creating notification:", error);
    throw error;
  }
};

// Helper functions for notification formatting
function mapNotificationType(backendType) {
  const typeMap = {
    ASSIGN_TASK: "task",
    MENTION_COMMENT: "mention",
    STATUS_CHANGE: "task",
    GENERAL: "system",
  };
  return typeMap[backendType] || "system";
}

function getNotificationTitle(type) {
  const titleMap = {
    ASSIGN_TASK: "Task assigned to you",
    MENTION_COMMENT: "You were mentioned",
    STATUS_CHANGE: "Task status changed",
    GENERAL: "Notification",
  };
  return titleMap[type] || "Notification";
}

function getActionUrl(entityType, entityId) {
  // Ensure entityId is converted to string
  const entityIdStr = entityId?.toString ? entityId.toString() : String(entityId);
  
  if (entityType === "TASK") {
    return `/dashboard`; // Redirect to dashboard instead of task detail
  } else if (entityType === "PROJECT") {
    return `/projects/${entityIdStr}`;
  } else if (entityType === "WORKSPACE") {
    return `/workspaces/${entityIdStr}`;
  }
  return "/dashboard";
}
