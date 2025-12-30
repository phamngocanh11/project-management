"use strict";

const { Task, Project, ProjectMember, WorkspaceMember, User } = require("../models");
const mongoose = require("mongoose");

/**
 * Get date range based on timeRange parameter
 */
function getDateRange(timeRange) {
  const now = new Date();
  let startDate;

  switch (timeRange) {
    case "week":
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
      break;
    case "month":
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - 1);
      break;
    case "quarter":
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - 3);
      break;
    default:
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - 1);
  }

  return { startDate, endDate: now };
}

/**
 * @desc    Get analytics data
 * @route   GET /api/analytics
 * @access  Private
 */
exports.getAnalytics = async (req, res) => {
  try {
    const { timeRange = "month", workspaceId, projectId } = req.query;
    const userId = req.user.id || req.user._id;
    const { startDate, endDate } = getDateRange(timeRange);

    // Build query filter
    const taskFilter = {
      createdTime: { $gte: startDate, $lte: endDate },
    };

    // Filter by workspace if provided
    if (workspaceId) {
      const projects = await Project.find({ workSpaceId: workspaceId }).select("_id").lean();
      const projectIds = projects.map((p) => p._id);
      taskFilter.projectId = { $in: projectIds };
    }

    // Filter by project if provided
    if (projectId) {
      taskFilter.projectId = mongoose.Types.ObjectId(projectId);
    }

    // Get user's accessible projects
    const userProjects = await ProjectMember.find({ userId }).select("projectId").lean();
    const accessibleProjectIds = userProjects.map((p) => p.projectId);

    // If no workspace/project filter, only show user's accessible projects
    if (!workspaceId && !projectId) {
      taskFilter.projectId = { $in: accessibleProjectIds };
    }

    // Get status IDs for "done" status
    const { Status } = require("../models");
    const doneStatuses = await Status.find({ 
      $or: [
        { name: { $regex: /^done$/i } },
        { name: { $regex: /^completed$/i } }
      ]
    }).select("_id").lean();
    const doneStatusIds = doneStatuses.map((s) => s._id);

    // Tasks Completed (tasks with "Done" status)
    const completedTasks = doneStatusIds.length > 0
      ? await Task.countDocuments({
          ...taskFilter,
          statusId: { $in: doneStatusIds },
        })
      : 0;

    // Tasks In Progress
    const inProgressStatuses = await Status.find({ 
      $or: [
        { name: { $regex: /^in.?progress$/i } },
        { name: { $regex: /^in.?review$/i } }
      ]
    }).select("_id").lean();
    const inProgressStatusIds = inProgressStatuses.map((s) => s._id);

    const tasksInProgress = inProgressStatusIds.length > 0
      ? await Task.countDocuments({
          ...taskFilter,
          statusId: { $in: inProgressStatusIds },
        })
      : 0;

    // Active Members
    const activeMembers = await ProjectMember.distinct("userId", {
      projectId: { $in: accessibleProjectIds },
    });

    // Total tasks for completion rate
    const totalTasks = await Task.countDocuments(taskFilter);
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Task Completion Trend (last 7 days)
    const trendData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(endDate);
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));

      // Count tasks that were completed on this day (status changed to Done)
      const dayCompleted = doneStatusIds.length > 0
        ? await Task.countDocuments({
            projectId: taskFilter.projectId,
            statusId: { $in: doneStatusIds },
            modifiedTime: { $gte: dayStart, $lte: dayEnd },
          })
        : 0;

      trendData.push({
        date: dayStart.toISOString().split("T")[0],
        dayName: dayStart.toLocaleDateString("en-US", { weekday: "short" }),
        completed: dayCompleted,
      });
    }

    // Tasks by Priority
    const priorityData = await Task.aggregate([
      { $match: taskFilter },
      {
        $group: {
          _id: "$priority",
          count: { $sum: 1 },
        },
      },
    ]);

    const priorityMap = {
      Highest: { label: "Urgent", color: "bg-error" },
      High: { label: "High", color: "bg-warning" },
      Medium: { label: "Medium", color: "bg-primary" },
      Low: { label: "Low", color: "bg-success" },
    };

    const tasksByPriority = Object.keys(priorityMap).map((priority) => {
      const found = priorityData.find((p) => p._id === priority);
      return {
        label: priorityMap[priority].label,
        value: found ? found.count : 0,
        color: priorityMap[priority].color,
      };
    });

    // Team Performance
    // Build filter for team performance - use accessible projects but don't limit by date
    // This shows overall performance, not just within timeRange
    const teamPerformanceFilter = {
      assigneeId: { $ne: null, $exists: true },
    };
    
    // Add projectId filter if available (to limit to accessible projects)
    if (taskFilter.projectId) {
      teamPerformanceFilter.projectId = taskFilter.projectId;
    } else if (accessibleProjectIds.length > 0) {
      // If no specific filter, use accessible projects
      teamPerformanceFilter.projectId = { $in: accessibleProjectIds };
    }
    
    const teamPerformance = await Task.aggregate([
      { $match: teamPerformanceFilter },
      {
        $group: {
          _id: "$assigneeId",
          completed: doneStatusIds.length > 0
            ? {
                $sum: {
                  $cond: [{ $in: ["$statusId", doneStatusIds] }, 1, 0],
                },
              }
            : 0,
          inProgress: inProgressStatusIds.length > 0
            ? {
                $sum: {
                  $cond: [{ $in: ["$statusId", inProgressStatusIds] }, 1, 0],
                },
              }
            : 0,
          total: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: false } }, // Only include users that exist
      {
        $project: {
          userId: "$_id",
          userName: "$user.userName",
          firstName: "$user.firstName",
          lastName: "$user.lastName",
          avatarUrl: "$user.avatarUrl",
          completed: { $ifNull: ["$completed", 0] },
          inProgress: { $ifNull: ["$inProgress", 0] },
          total: { $ifNull: ["$total", 0] },
          completionRate: {
            $cond: [
              { $gt: [{ $ifNull: ["$total", 0] }, 0] },
              { 
                $multiply: [
                  { 
                    $divide: [
                      { $ifNull: ["$completed", 0] }, 
                      { $ifNull: ["$total", 0] }
                    ] 
                  }, 
                  100
                ] 
              },
              0,
            ],
          },
        },
      },
      { $match: { total: { $gt: 0 } } }, // Only include members with at least one task
      { $sort: { completed: -1, total: -1 } },
      { $limit: 10 },
    ]);

    // Calculate previous period for comparison
    const previousStartDate = new Date(startDate);
    const periodDays = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));
    previousStartDate.setDate(previousStartDate.getDate() - periodDays);

    const previousCompleted = await Task.countDocuments({
      ...taskFilter,
      createdTime: { $gte: previousStartDate, $lt: startDate },
      statusId: { $in: doneStatusIds },
    });

    const previousTotal = await Task.countDocuments({
      ...taskFilter,
      createdTime: { $gte: previousStartDate, $lt: startDate },
    });

    const previousCompletionRate = previousTotal > 0 
      ? Math.round((previousCompleted / previousTotal) * 100) 
      : 0;

    // Calculate trends
    const tasksCompletedTrend = completedTasks > previousCompleted
      ? Math.round(((completedTasks - previousCompleted) / Math.max(previousCompleted, 1)) * 100)
      : (completedTasks < previousCompleted
          ? -Math.round(((previousCompleted - completedTasks) / Math.max(previousCompleted, 1)) * 100)
          : 0);

    const completionRateTrend = completionRate > previousCompletionRate
      ? completionRate - previousCompletionRate
      : (completionRate < previousCompletionRate
          ? -(previousCompletionRate - completionRate)
          : 0);

    res.json({
      success: true,
      data: {
        metrics: {
          tasksCompleted: {
            value: completedTasks,
            trend: tasksCompletedTrend,
          },
          tasksInProgress: {
            value: tasksInProgress,
            trend: 0, // Can calculate if needed
          },
          activeMembers: {
            value: activeMembers.length,
            trend: 0, // Can calculate if needed
          },
          completionRate: {
            value: completionRate,
            trend: completionRateTrend,
          },
        },
        trendData,
        tasksByPriority,
        teamPerformance: teamPerformance.map((member) => ({
          userId: member.userId?.toString(),
          name: member.firstName && member.lastName
            ? `${member.firstName} ${member.lastName}`
            : member.userName || "Unknown",
          avatarUrl: member.avatarUrl,
          completed: member.completed || 0,
          inProgress: member.inProgress || 0,
          completionRate: Math.round(member.completionRate || 0),
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch analytics",
      details: error.message,
    });
  }
};

