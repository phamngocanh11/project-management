"use strict";

const { Notification, Comment, Task, Project, User } = require("../models");

/**
 * @desc    Get recent activities for dashboard
 * @route   GET /api/activities
 * @access  Private
 */
exports.getActivities = async (req, res) => {
  try {
    const { limit = 20 } = req.query;
    const userId = req.user.id || req.user._id;
    const activities = [];

    // Get user's accessible projects
    const { ProjectMember } = require("../models");
    const mongoose = require("mongoose");
    const userIdObjectId = typeof userId === 'string' ? new mongoose.Types.ObjectId(userId) : userId;
    const userProjects = await ProjectMember.find({ userId: userIdObjectId }).select("projectId").lean();
    const accessibleProjectIds = userProjects.map((p) => p.projectId.toString());

    // Get recent notifications (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const notifications = await Notification.find({
      recipientId: userIdObjectId,
      createdTime: { $gte: sevenDaysAgo },
    })
      .populate("actorId", "userName firstName lastName")
      .sort({ createdTime: -1 })
      .limit(parseInt(limit))
      .lean();

    // Transform notifications to activities
    for (const notif of notifications) {
      const actor = notif.actorId;
      const actorName = actor && (actor.firstName && actor.lastName 
        ? `${actor.firstName} ${actor.lastName}` 
        : actor.userName) || "Someone";

      let activityType = "task-updated";
      let action = "updated";
      
      if (notif.type === "ASSIGN_TASK") {
        activityType = "task-created";
        action = "assigned you";
      } else if (notif.type === "STATUS_CHANGE") {
        activityType = "task-completed";
        action = "changed status";
      } else if (notif.type === "MENTION_COMMENT") {
        activityType = "comment";
        action = "mentioned you in";
      } else if (notif.type === "GENERAL") {
        activityType = "member-added";
        action = "added you to";
      }

      activities.push({
        id: notif._id.toString(),
        type: activityType,
        user: actorName,
        action: action,
        target: notif.message.split(":")[1]?.trim() || notif.message,
        timestamp: notif.createdTime,
      });
    }

    // Get recent comments on user's accessible projects/tasks
    const comments = await Comment.find({
      entityType: { $in: ["TASK", "PROJECT"] },
      createdTime: { $gte: sevenDaysAgo },
    })
      .populate("userId", "userName firstName lastName")
      .populate("entityId")
      .sort({ createdTime: -1 })
      .limit(parseInt(limit))
      .lean();

    for (const comment of comments) {
      // Only include comments on accessible projects/tasks
      if (comment.entityType === "PROJECT") {
        if (!accessibleProjectIds.includes(comment.entityId?.toString())) {
          continue;
        }
      } else if (comment.entityType === "TASK") {
        const task = await Task.findById(comment.entityId).lean();
        if (!task || !accessibleProjectIds.includes(task.projectId?.toString())) {
          continue;
        }
      }

      const commenter = comment.userId;
      const commenterName = commenter && (commenter.firstName && commenter.lastName 
        ? `${commenter.firstName} ${commenter.lastName}` 
        : commenter.userName) || "Someone";

      let targetName = "item";
      if (comment.entityType === "TASK") {
        const task = await Task.findById(comment.entityId).select("name").lean();
        targetName = task?.name || "task";
      } else if (comment.entityType === "PROJECT") {
        const project = await Project.findById(comment.entityId).select("name").lean();
        targetName = project?.name || "project";
      }

      // Skip if already added from notifications
      const existingActivity = activities.find(
        (a) => a.type === "comment" && a.user === commenterName && a.target === targetName
      );
      if (!existingActivity) {
        activities.push({
          id: `comment-${comment._id.toString()}`,
          type: "comment",
          user: commenterName,
          action: "commented on",
          target: targetName,
          timestamp: comment.createdTime,
        });
      }
    }

    // Get recent task completions
    const { Status } = require("../models");
    const doneStatuses = await Status.find({ 
      $or: [
        { name: { $regex: /^done$/i } },
        { name: { $regex: /^completed$/i } }
      ]
    }).select("_id").lean();
    const doneStatusIds = doneStatuses.map((s) => s._id);

    if (doneStatusIds.length > 0) {
      const completedTasks = await Task.find({
        projectId: { $in: accessibleProjectIds.map(id => new mongoose.Types.ObjectId(id)) },
        statusId: { $in: doneStatusIds },
        modifiedTime: { $gte: sevenDaysAgo },
      })
        .populate("assigneeId", "userName firstName lastName")
        .populate("modifiedBy", "userName firstName lastName")
        .sort({ modifiedTime: -1 })
        .limit(parseInt(limit))
        .lean();

      for (const task of completedTasks) {
        const assignee = task.assigneeId;
        const assigneeName = assignee && (assignee.firstName && assignee.lastName 
          ? `${assignee.firstName} ${assignee.lastName}` 
          : assignee.userName) || "Someone";

        // Skip if already added from notifications
        const existingActivity = activities.find(
          (a) => a.type === "task-completed" && a.user === assigneeName && a.target === task.name
        );
        if (!existingActivity) {
          activities.push({
            id: `task-${task._id.toString()}`,
            type: "task-completed",
            user: assigneeName,
            action: "completed",
            target: task.name,
            timestamp: task.modifiedTime || task.createdTime,
          });
        }
      }
    }

    // Sort all activities by timestamp (most recent first)
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Limit to requested number
    const limitedActivities = activities.slice(0, parseInt(limit));

    res.json({
      success: true,
      data: limitedActivities,
    });
  } catch (error) {
    console.error("Error fetching activities:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch activities",
      details: error.message,
    });
  }
};

