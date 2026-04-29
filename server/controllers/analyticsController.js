"use strict";

const {
  Task,
  Project,
  ProjectMember,
  WorkspaceMember,
  User,
  Workspace,
} = require("../models");
const mongoose = require("mongoose");

/**
 * Get date range based on timeRange parameter
 */
function getDateRange(timeRange) {
  const now = new Date();
  let startDate;

  switch (timeRange) {
    case "day":
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 1);
      break;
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

function startOfLocalDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfLocalDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function formatMMDD(d) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}`;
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

    // Task Completion Trend (depends on timeRange; based on modifiedTime when reaching Done)
    const trendData = [];
    if (doneStatusIds.length > 0) {
      if (timeRange === "day") {
        const end = new Date(endDate);
        const start = new Date(end);
        start.setHours(start.getHours() - 23, 0, 0, 0);

        const hourKeyFn = (d) => {
          const x = new Date(d);
          x.setMinutes(0, 0, 0);
          x.setSeconds(0, 0);
          x.setMilliseconds(0);
          return x.getTime();
        };

        const grouped = await Task.aggregate([
          {
            $match: {
              projectId: taskFilter.projectId,
              statusId: { $in: doneStatusIds },
              modifiedTime: { $gte: start, $lte: end },
            },
          },
          {
            $group: {
              _id: {
                $dateTrunc: { date: "$modifiedTime", unit: "hour" },
              },
              completed: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]);

        const map = new Map(
          grouped.map((g) => [hourKeyFn(g._id), g.completed])
        );

        for (let h = 0; h < 24; h++) {
          const slot = new Date(start.getTime() + h * 3600000);
          const k = hourKeyFn(slot);
          const label = slot.toLocaleTimeString("en-US", {
            hour: "numeric",
            hour12: true,
          });
          trendData.push({
            date: slot.toISOString(),
            dayName: label,
            completed: map.get(k) ?? 0,
          });
        }
      } else if (timeRange === "quarter") {
        // 12 weeks, grouped by week start date.
        // Use dateTrunc so grouping key matches our fill buckets.
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        const endWeekStart = new Date(end);
        // align to local week start (Mon vs Sun differs); keep consistent with Mongo's $dateTrunc unit:"week"
        // which uses Sunday as the start of week by default. We'll mirror that here.
        endWeekStart.setHours(0, 0, 0, 0);
        endWeekStart.setDate(endWeekStart.getDate() - endWeekStart.getDay());

        const start = new Date(endWeekStart);
        start.setDate(start.getDate() - 7 * 11); // inclusive 12 buckets
        start.setHours(0, 0, 0, 0);

        const grouped = await Task.aggregate([
          {
            $match: {
              projectId: taskFilter.projectId,
              statusId: { $in: doneStatusIds },
              modifiedTime: { $gte: start, $lte: end },
            },
          },
          {
            $group: {
              _id: {
                $dateTrunc: { date: "$modifiedTime", unit: "week" },
              },
              completed: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]);

        const map = new Map(
          grouped.map((g) => [new Date(g._id).toISOString().split("T")[0], g.completed])
        );

        for (let i = 0; i < 12; i++) {
          const weekStart = new Date(start);
          weekStart.setDate(weekStart.getDate() + i * 7);
          const key = weekStart.toISOString().split("T")[0];
          trendData.push({
            date: key,
            dayName: formatMMDD(weekStart),
            completed: map.get(key) ?? 0,
          });
        }
      } else {
        // week = 7 days, month = 30 days
        const days = timeRange === "week" ? 7 : 30;
        const end = endOfLocalDay(endDate);
        const start = startOfLocalDay(new Date(end));
        start.setDate(start.getDate() - (days - 1));

        const grouped = await Task.aggregate([
          {
            $match: {
              projectId: taskFilter.projectId,
              statusId: { $in: doneStatusIds },
              modifiedTime: { $gte: start, $lte: end },
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$modifiedTime" },
              },
              completed: { $sum: 1 },
            },
          },
        ]);
        const map = new Map(grouped.map((g) => [g._id, g.completed]));

        for (let i = 0; i < days; i++) {
          const d = new Date(start);
          d.setDate(d.getDate() + i);
          const key = d.toISOString().split("T")[0];
          trendData.push({
            date: key,
            dayName: timeRange === "week" ? d.toLocaleDateString("en-US", { weekday: "short" }) : formatMMDD(d),
            completed: map.get(key) ?? 0,
          });
        }
      }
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
          email: "$user.email",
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
    const periodDays = Math.max(
      1,
      Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24))
    );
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

    // Top projects by task volume (for analytics project grid)
    const projectsOverview = [];
    if (accessibleProjectIds.length > 0) {
      const topProjects = await Task.aggregate([
        { $match: { projectId: { $in: accessibleProjectIds } } },
        { $group: { _id: "$projectId", taskCount: { $sum: 1 } } },
        { $sort: { taskCount: -1 } },
        { $limit: 8 },
      ]);
      const now = new Date();
      for (const row of topProjects) {
        const proj = await Project.findById(row._id).select("name workSpaceId").lean();
        if (!proj) continue;
        const ws = await Workspace.findById(proj.workSpaceId).select("name").lean();
        const overdueQ = {
          projectId: row._id,
          endDate: { $lt: now, $ne: null },
        };
        if (doneStatusIds.length > 0) {
          overdueQ.statusId = { $nin: doneStatusIds };
        }
        const overdueCount = await Task.countDocuments(overdueQ);
        const inProgressCount =
          inProgressStatusIds.length > 0
            ? await Task.countDocuments({
                projectId: row._id,
                statusId: { $in: inProgressStatusIds },
              })
            : 0;
        projectsOverview.push({
          projectId: row._id.toString(),
          name: proj.name,
          workspaceName: ws?.name || "",
          taskCount: row.taskCount,
          overdueCount,
          inProgressCount,
        });
      }
    }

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
        projectsOverview,
        teamPerformance: teamPerformance.map((member) => ({
          userId: member.userId?.toString(),
          name: member.firstName && member.lastName
            ? `${member.firstName} ${member.lastName}`
            : member.userName || "Unknown",
          email: member.email || "",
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

