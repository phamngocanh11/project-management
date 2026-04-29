"use strict";

const Task = require("../models/Task");
const TaskTag = require("../models/TaskTag");
const TaskCoordinator = require("../models/TaskCoordinator");
const Comment = require("../models/Comment");
const Attachment = require("../models/Attachment");
const { transformTask, transformTasks } = require("../utils/transformData");

/**
 * @desc    Get tasks with filters
 * @route   GET /api/tasks
 * @access  Private
 */
exports.getTasks = async (req, res) => {
  try {
    const {
      projectId,
      assigneeId,
      statusId,
      priority,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (projectId) {
      // Validate MongoDB ObjectId format (24 hex characters)
      if (
        typeof projectId === "string" &&
        /^[0-9a-fA-F]{24}$/.test(projectId)
      ) {
        filter.projectId = projectId;
      } else {
        return res.status(400).json({
          success: false,
          error:
            "Invalid projectId format. Expected MongoDB ObjectId (24 hex characters).",
        });
      }
    }
    if (assigneeId) filter.assigneeId = assigneeId;
    if (statusId) filter.statusId = statusId;
    if (priority) filter.priority = priority;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const tasks = await Task.find(filter)
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .populate("statusId", "name color backgroundColor")
      .populate("importanceId", "name color backgroundColor")
      .sort({ createdTime: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Task.countDocuments(filter);

    // Attach coordinators + tags so frontend can do richer filtering (calendar conflicts, tags, etc.)
    if (tasks.length > 0) {
      const taskIds = tasks.map((t) => t._id);

      const [coordinatorRows, taskTagRows] = await Promise.all([
        TaskCoordinator.find({ taskId: { $in: taskIds } })
          .populate("userId", "userName email firstName lastName avatarUrl")
          .lean(),
        TaskTag.find({ taskId: { $in: taskIds } })
          .populate("tagId", "name color backgroundColor")
          .sort({ index: 1 })
          .lean(),
      ]);

      const coordinatorsByTaskId = new Map();
      for (const row of coordinatorRows) {
        const taskIdStr = row.taskId?.toString?.() ?? row.taskId;
        if (!taskIdStr) continue;
        if (!coordinatorsByTaskId.has(taskIdStr))
          coordinatorsByTaskId.set(taskIdStr, []);
        // `userId` is populated here (lean), so we can pass it through transformUser.
        coordinatorsByTaskId.get(taskIdStr).push(row.userId);
      }

      const tagsByTaskId = new Map();
      for (const row of taskTagRows) {
        const taskIdStr = row.taskId?.toString?.() ?? row.taskId;
        if (!taskIdStr) continue;
        if (!tagsByTaskId.has(taskIdStr)) tagsByTaskId.set(taskIdStr, []);
        // `tagId` is populated here (lean), so transformTask can read `tag.name`.
        tagsByTaskId.get(taskIdStr).push(row.tagId);
      }

      for (const t of tasks) {
        const taskIdStr = t._id?.toString?.() ?? t._id;
        t.coordinators = coordinatorsByTaskId.get(taskIdStr) || [];
        t.tags = tagsByTaskId.get(taskIdStr) || [];
      }
    }

    // Transform tasks to frontend format
    const transformedTasks = tasks.map(transformTask).filter(Boolean);

    res.json({
      success: true,
      data: {
        tasks: transformedTasks,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch tasks",
      details: error.message,
    });
  }
};

/**
 * @desc    Get task by ID with full details
 * @route   GET /api/tasks/:id
 * @access  Private (requireTaskAccess middleware)
 */
exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    // Task already loaded and permission checked by requireTaskAccess middleware
    // Just need to populate and add related data

    const task = await Task.findById(id)
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .populate("statusId", "name color backgroundColor")
      .populate("importanceId", "name color backgroundColor")
      .populate("createdBy", "userName email firstName lastName")
      .lean();

    if (!task) {
      return res.status(404).json({
        success: false,
        error: "Task not found",
      });
    }

    // Get coordinators
    const coordinators = await TaskCoordinator.find({ taskId: id })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .lean();

    task.coordinators = coordinators.map((c) => c.userId);

    // Get tags
    const taskTags = await TaskTag.find({ taskId: id })
      .populate("tagId", "name color backgroundColor")
      .sort({ index: 1 })
      .lean();

    task.tags = taskTags.map((tt) => tt.tagId);

    // Get comments
    const comments = await Comment.find({
      entityType: "TASK",
      entityId: id,
    })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .sort({ createdTime: -1 })
      .lean();

    task.comments = comments;

    // Get attachments
    const attachments = await Attachment.find({
      entityType: "TASK",
      entityId: id,
    })
      .populate("uploaderId", "userName email")
      .sort({ uploadTime: -1 })
      .lean();

    task.attachments = attachments;

    // Get subtasks
    const subtasks = await Task.find({ parentId: id })
      .populate("assigneeId", "userName email")
      .populate("statusId", "name color")
      .lean();

    task.subtasks = subtasks;

    // Transform task to frontend format
    const transformedTask = transformTask(task);

    // Add user's role for this task (for frontend permissions)
    if (req.projectMembership) {
      transformedTask.userRole = req.projectMembership.role;
    } else if (req.workspaceMembership) {
      transformedTask.userRole = req.workspaceMembership.role;
    }

    res.json({
      success: true,
      data: transformedTask,
    });
  } catch (error) {
    console.error("Get task error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch task",
    });
  }
};

/**
 * @desc    Create new task
 * @route   POST /api/tasks
 * @access  Private
 */
exports.createTask = async (req, res) => {
  try {
    const {
      name,
      description,
      projectId,
      statusId,
      assigneeId,
      priority,
      importanceId,
      startDate,
      endDate,
      dueDate, // Frontend sends dueDate, map to endDate
      parentId,
      coordinatorIds = [],
      tagIds = [],
    } = req.body;

    const userId = req.user.id;

    if (!name || !projectId) {
      return res.status(400).json({
        success: false,
        error: "Task name and project ID are required",
      });
    }

    // Convert userId to ObjectId if needed (needed for status creation)
    const mongoose = require("mongoose");
    const userIdObjectId =
      typeof userId === "string" ? new mongoose.Types.ObjectId(userId) : userId;

    // If statusId is a string (status name), find the actual Status document
    let actualStatusId = statusId;
    if (
      statusId &&
      typeof statusId === "string" &&
      !/^[0-9a-fA-F]{24}$/.test(statusId)
    ) {
      // It's a status name like "todo", "in-progress", etc.
      // Get project to find taskGroupStatusId
      const { Project } = require("../models");
      const project = await Project.findById(projectId).lean();

      if (project && project.taskGroupStatusId) {
        const { Status } = require("../models");
        const statusNameMap = {
          todo: "To Do",
          "in-progress": "In Progress",
          "in-review": "In Review",
          done: "Done",
        };

        const actualStatusName =
          statusNameMap[statusId.toLowerCase()] || statusId;
        const statusDoc = await Status.findOne({
          name: actualStatusName,
          groupStatusId: project.taskGroupStatusId,
        });

        if (statusDoc) {
          actualStatusId = statusDoc._id;
        } else {
          // If status not found, try to find any status with that name in the group
          const fallbackStatus = await Status.findOne({
            groupStatusId: project.taskGroupStatusId,
          }).sort({ index: 1 });

          if (fallbackStatus) {
            actualStatusId = fallbackStatus._id;
          } else {
            // Create default statuses if they don't exist
            const defaultStatuses = [
              {
                name: "To Do",
                index: 0,
                color: "#6b7280",
                backgroundColor: "#f3f4f6",
              },
              {
                name: "In Progress",
                index: 1,
                color: "#3b82f6",
                backgroundColor: "#dbeafe",
              },
              {
                name: "In Review",
                index: 2,
                color: "#f59e0b",
                backgroundColor: "#fef3c7",
              },
              {
                name: "Done",
                index: 3,
                color: "#10b981",
                backgroundColor: "#d1fae5",
              },
            ];

            const createdStatuses = await Status.insertMany(
              defaultStatuses.map((status) => ({
                ...status,
                groupStatusId: project.taskGroupStatusId,
                createdBy: userIdObjectId,
              })),
            );

            // Use the status that matches the requested one, or first one as fallback
            const matchingStatus = createdStatuses.find((s) => {
              const statusNameMap = {
                todo: "To Do",
                "in-progress": "In Progress",
                "in-review": "In Review",
                done: "Done",
              };
              return (
                s.name === (statusNameMap[statusId.toLowerCase()] || statusId)
              );
            });

            actualStatusId = matchingStatus?._id || createdStatuses[0]._id;
          }
        }
      }
    }

    // Map priority from frontend format to backend format
    let actualPriority = priority || "Medium";
    if (priority && typeof priority === "string") {
      const priorityMap = {
        low: "Low",
        medium: "Medium",
        high: "High",
        urgent: "Highest",
      };
      actualPriority = priorityMap[priority.toLowerCase()] || priority;
    }

    // Map dueDate (from frontend) to endDate (backend field)
    const actualEndDate = dueDate !== undefined ? dueDate : endDate;

    // Prevent overlapping schedules within the same project for any user
    // involved in the task (assignee + coordinators).
    //
    // Rule (day granularity, inclusive):
    //   [startDate, endDate] overlaps [otherStartDate, otherEndDate]
    // where startDate defaults to endDate if missing.
    const toUTCStartMs = (value) => {
      if (value === null || value === undefined || value === "") return null;
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return null;
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    };

    const candidateEndMs = toUTCStartMs(actualEndDate);
    const candidateStartMs = toUTCStartMs(
      startDate !== undefined && startDate !== null && startDate !== ""
        ? startDate
        : actualEndDate,
    );

    const candidateUserIds = Array.from(
      new Set([
        ...(assigneeId ? [assigneeId] : []),
        ...(Array.isArray(coordinatorIds) ? coordinatorIds : []),
      ]),
    ).filter(Boolean);

    if (
      candidateUserIds.length > 0 &&
      candidateEndMs !== null &&
      candidateStartMs !== null
    ) {
      // 1) Tasks where the user is the assignee
      const assignedTasks = await Task.find(
        {
          projectId,
          assigneeId: { $in: candidateUserIds },
          endDate: { $ne: null },
        },
        { name: 1, startDate: 1, endDate: 1 },
      ).lean();

      // 2) Tasks where the user is a coordinator
      const coordinatingTaskIds = await TaskCoordinator.find(
        {
          userId: { $in: candidateUserIds },
        },
        { taskId: 1 },
      ).distinct("taskId");

      const coordinatedTasks =
        coordinatingTaskIds && coordinatingTaskIds.length > 0
          ? await Task.find(
              {
                projectId,
                _id: { $in: coordinatingTaskIds },
                endDate: { $ne: null },
              },
              { name: 1, startDate: 1, endDate: 1 },
            ).lean()
          : [];

      const allRelatedTasks = [...assignedTasks, ...coordinatedTasks];
      const dedupedById = new Map(
        allRelatedTasks.map((t) => [t._id?.toString?.() || t._id, t]),
      );

      const overlaps = Array.from(dedupedById.values()).find((t) => {
        const existingEndMs = toUTCStartMs(t.endDate);
        const existingStartMs = toUTCStartMs(
          t.startDate !== null && t.startDate !== undefined
            ? t.startDate
            : t.endDate,
        );
        if (existingEndMs === null || existingStartMs === null) return false;
        return (
          candidateStartMs <= existingEndMs && candidateEndMs >= existingStartMs
        );
      });

      if (overlaps) {
        return res.status(409).json({
          success: false,
          error:
            "Task schedule overlaps with another task assigned/coordinated to you for the selected dates.",
          details: {
            conflictingTaskName: overlaps.name,
          },
        });
      }
    }

    const task = await Task.create({
      name: name.trim(),
      description: description || "",
      projectId,
      statusId: actualStatusId,
      assigneeId,
      priority: actualPriority,
      importanceId,
      startDate,
      endDate: actualEndDate,
      parentId,
      createdBy: userIdObjectId,
      modifiedBy: userIdObjectId,
    });

    // -----------------------------
    // Idempotent multi-step pipeline:
    // 1) Insert coordinators/tags without failing on duplicates.
    // 2) Create notifications only if they don't exist yet.
    // -----------------------------

    // Deduplicate inputs while preserving order.
    const dedupedCoordinatorIds = Array.from(
      new Set((coordinatorIds || []).map((x) => x.toString())),
    ).filter(Boolean);
    const dedupedTagIds = Array.from(
      new Set((tagIds || []).map((x) => x.toString())),
    ).filter(Boolean);

    // Add coordinators (skip if already exists for (taskId,userId))
    if (dedupedCoordinatorIds.length > 0) {
      try {
        const existing = await TaskCoordinator.find(
          { taskId: task._id, userId: { $in: dedupedCoordinatorIds } },
          { userId: 1, index: 1 },
        ).lean();
        const existingUserIds = new Set(
          existing.map((e) => e.userId?.toString?.() || e.userId),
        );

        const maxIndexDoc = await TaskCoordinator.findOne({ taskId: task._id })
          .sort({ index: -1 })
          .lean();
        const baseIndex = (maxIndexDoc?.index || 0) + 1;

        const missingIds = dedupedCoordinatorIds.filter(
          (id) => !existingUserIds.has(id),
        );
        if (missingIds.length > 0) {
          const coordinators = missingIds.map((coordId, idx) => ({
            taskId: task._id,
            userId: coordId,
            index: baseIndex + idx,
            createdBy: userId,
          }));
          await TaskCoordinator.insertMany(coordinators, { ordered: false });
        }
      } catch (error) {
        console.warn("Failed to insert coordinators (idempotent):", error);
      }
    }

    // Add tags (skip if already exists for (taskId,tagId))
    if (dedupedTagIds.length > 0) {
      try {
        const existing = await TaskTag.find(
          { taskId: task._id, tagId: { $in: dedupedTagIds } },
          { tagId: 1, index: 1 },
        ).lean();
        const existingTagIds = new Set(
          existing.map((e) => e.tagId?.toString?.() || e.tagId),
        );

        const maxIndexDoc = await TaskTag.findOne({ taskId: task._id })
          .sort({ index: -1 })
          .lean();
        const baseIndex = (maxIndexDoc?.index || 0) + 1;

        const missingIds = dedupedTagIds.filter(
          (id) => !existingTagIds.has(id),
        );
        if (missingIds.length > 0) {
          const tags = missingIds.map((tagId, idx) => ({
            taskId: task._id,
            tagId,
            index: baseIndex + idx,
            createdBy: userId,
          }));
          await TaskTag.insertMany(tags, { ordered: false });
        }
      } catch (error) {
        console.warn("Failed to insert tags (idempotent):", error);
      }
    }

    // Create notifications if not already created for the same (recipient,actor,type,entity)
    try {
      const { createNotification } = require("./notificationController");
      const { User, Notification } = require("../models");

      const alreadyHave = async (params) => {
        const existing = await Notification.findOne(params).lean();
        return !!existing;
      };

      // Assignee notification
      if (assigneeId && assigneeId.toString() !== userId.toString()) {
        const creator = await User.findById(userId).lean();
        const creatorName =
          creator && creator.firstName && creator.lastName
            ? `${creator.firstName} ${creator.lastName}`
            : creator?.userName;

        if (creatorName) {
          const exists = await alreadyHave({
            type: "ASSIGN_TASK",
            recipientId: assigneeId,
            actorId: userIdObjectId,
            entityType: "TASK",
            entityId: task._id,
          });

          if (!exists) {
            await createNotification({
              message: `${creatorName} assigned you a task: "${name.trim()}"`,
              type: "ASSIGN_TASK",
              recipientId: assigneeId,
              actorId: userIdObjectId,
              entityType: "TASK",
              entityId: task._id,
              createdBy: userIdObjectId,
            });
          }
        }
      }

      // Coordinator notifications
      if (dedupedCoordinatorIds.length > 0) {
        const creator = await User.findById(userId).lean();
        const creatorName =
          creator && creator.firstName && creator.lastName
            ? `${creator.firstName} ${creator.lastName}`
            : creator?.userName || "Someone";

        for (const coordId of dedupedCoordinatorIds) {
          if (coordId.toString() === userId.toString()) continue;

          const exists = await alreadyHave({
            type: "ASSIGN_TASK",
            recipientId: coordId,
            actorId: userIdObjectId,
            entityType: "TASK",
            entityId: task._id,
          });

          if (exists) continue;

          await createNotification({
            message: `${creatorName} added you as a coordinator for task: "${name.trim()}"`,
            type: "ASSIGN_TASK",
            recipientId: coordId,
            actorId: userIdObjectId,
            entityType: "TASK",
            entityId: task._id,
            createdBy: userIdObjectId,
          });
        }
      }
    } catch (error) {
      console.warn("Failed to create notifications (idempotent):", error);
    }

    // Check for soft warnings (workload management)
    const warnings = [];
    if (assigneeId && startDate && actualEndDate) {
      try {
        // Count overlapping tasks for this assignee in the date range
        const overlappingTasks = await Task.countDocuments({
          assigneeId: assigneeId,
          _id: { $ne: task._id }, // Don't count the current task
          $or: [
            {
              startDate: { $lte: actualEndDate },
              endDate: { $gte: startDate },
            },
          ],
        });

        // If 3 or more overlapping tasks, warn user about high workload
        if (overlappingTasks >= 3) {
          warnings.push({
            type: "HIGH_WORKLOAD",
            message: `This assignee already has ${overlappingTasks} other tasks during this period. Consider redistributing workload.`,
            severity: "warning",
            count: overlappingTasks,
          });
        }
      } catch (error) {
        console.warn("Failed to check task overlap for warnings:", error);
        // Don't fail the creation if warning check fails
      }
    }

    // Populate and transform task
    const populatedTask = await Task.findById(task._id)
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .populate("statusId", "name color backgroundColor")
      .populate("importanceId", "name color backgroundColor")
      .lean();

    const transformedTask = transformTask(populatedTask);

    res.status(201).json({
      success: true,
      data: transformedTask,
      warnings: warnings.length > 0 ? warnings : null,
    });
  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create task",
    });
  }
};

/**
 * @desc    Update task
 * @route   PUT /api/tasks/:id
 * @access  Private
 */
exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const mongoose = require("mongoose");
    const userIdObjectId =
      typeof userId === "string" ? new mongoose.Types.ObjectId(userId) : userId;

    const oldTask = await Task.findById(id).lean();
    if (!oldTask) {
      return res.status(404).json({
        success: false,
        error: "Task not found",
      });
    }

    const { Project, ProjectMember } = require("../models");
    const project = await Project.findById(oldTask.projectId).lean();
    const membership = await ProjectMember.findOne({
      projectId: oldTask.projectId,
      userId,
    }).lean();
    const isProjectManager = membership?.role === "project-manager";
    const isTaskCreator = oldTask.createdBy?.toString() === userId.toString();
    const isAssignee = oldTask.assigneeId?.toString() === userId.toString();
    if (
      !isProjectManager &&
      !isTaskCreator &&
      !isAssignee &&
      project?.createdBy?.toString() !== userId.toString()
    ) {
      return res.status(403).json({
        success: false,
        error: "You don't have permission to update this task",
      });
    }

    const {
      name,
      description,
      statusId,
      assigneeId,
      priority,
      importanceId,
      progress,
      startDate,
      endDate,
      dueDate, // Frontend sends dueDate, map to endDate
    } = req.body;

    // If statusId is a string (status name), find the actual Status document
    let actualStatusId = statusId;
    if (
      statusId &&
      typeof statusId === "string" &&
      !/^[0-9a-fA-F]{24}$/.test(statusId)
    ) {
      // It's a status name like "todo", "in-progress", etc.
      // Map to actual status name in database
      const { Status } = require("../models");
      const statusNameMap = {
        todo: "To Do",
        "in-progress": "In Progress",
        "in-review": "In Review",
        done: "Done",
      };

      const actualStatusName =
        statusNameMap[statusId.toLowerCase()] || statusId;
      const statusDoc = await Status.findOne({ name: actualStatusName });

      if (statusDoc) {
        actualStatusId = statusDoc._id;
      } else {
        actualStatusId = undefined; // Don't update if status not found
      }
    }

    // Map priority from frontend format to backend format
    let actualPriority = priority;
    if (priority) {
      const priorityMap = {
        low: "Low",
        medium: "Medium",
        high: "High",
        urgent: "Highest",
      };
      actualPriority = priorityMap[priority.toLowerCase()] || priority;
    }

    const updateData = {
      modifiedBy: userId,
      modifiedTime: new Date(),
    };

    // Only add fields that are provided
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (actualStatusId !== undefined) updateData.statusId = actualStatusId;
    if (assigneeId !== undefined) updateData.assigneeId = assigneeId;
    if (actualPriority !== undefined) updateData.priority = actualPriority;
    if (importanceId !== undefined) updateData.importanceId = importanceId;
    if (progress !== undefined) updateData.progress = progress;
    if (startDate !== undefined) updateData.startDate = startDate;
    // Map dueDate (from frontend) to endDate (backend field)
    if (dueDate !== undefined) {
      updateData.endDate = dueDate || null; // Allow clearing due date
    } else if (endDate !== undefined) {
      updateData.endDate = endDate || null; // Also support endDate for backward compatibility
    }

    // NOTE: Schedule overlap check disabled for better UX
    // Users can now have overlapping tasks - useful for complex projects
    // where one person manages multiple concurrent streams

    const task = await Task.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        error: "Task not found",
      });
    }

    // Check for soft warnings (workload management)
    const warnings = [];
    const taskAssigneeId = task.assigneeId || oldTask.assigneeId;
    const taskStartDate = task.startDate || oldTask.startDate;
    const taskEndDate = task.endDate || oldTask.endDate;

    if (taskAssigneeId && taskStartDate && taskEndDate) {
      try {
        // Count overlapping tasks for this assignee in the date range
        const overlappingTasks = await Task.countDocuments({
          assigneeId: taskAssigneeId,
          _id: { $ne: id }, // Don't count the current task
          $or: [
            {
              startDate: { $lte: taskEndDate },
              endDate: { $gte: taskStartDate },
            },
          ],
        });

        // If 3 or more overlapping tasks, warn user about high workload
        if (overlappingTasks >= 3) {
          warnings.push({
            type: "HIGH_WORKLOAD",
            message: `This assignee already has ${overlappingTasks} other tasks during this period. Consider redistributing workload.`,
            severity: "warning",
            count: overlappingTasks,
          });
        }
      } catch (error) {
        console.warn("Failed to check task overlap for warnings:", error);
        // Don't fail the update if warning check fails
      }
    }

    // Create notifications for status changes, assignee changes
    if (oldTask) {
      // Create notification for assignee changes
      if (assigneeId !== undefined) {
        const oldAssigneeId = oldTask.assigneeId?.toString();
        const newAssigneeId = assigneeId?.toString();

        if (
          newAssigneeId &&
          newAssigneeId !== oldAssigneeId &&
          newAssigneeId !== userId.toString()
        ) {
          try {
            const { createNotification } = require("./notificationController");
            const { User } = require("../models");
            const assignee = await User.findById(newAssigneeId).lean();
            const updater = await User.findById(userId).lean();

            if (assignee && updater) {
              const updaterName =
                updater.firstName && updater.lastName
                  ? `${updater.firstName} ${updater.lastName}`
                  : updater.userName;

              await createNotification({
                message: `${updaterName} assigned you a task: "${oldTask.name}"`,
                type: "ASSIGN_TASK",
                recipientId: newAssigneeId,
                actorId: userIdObjectId,
                entityType: "TASK",
                entityId: id,
                createdBy: userIdObjectId,
              });
            }
          } catch (error) {
            console.warn("Failed to create assignment notification:", error);
          }
        }
      }

      // Create notification for status changes
      if (actualStatusId !== undefined) {
        const oldStatusId = oldTask.statusId?.toString();
        const newStatusId = actualStatusId?.toString();

        if (newStatusId && newStatusId !== oldStatusId && task.assigneeId) {
          try {
            const { createNotification } = require("./notificationController");
            const { User, Status } = require("../models");
            const assignee = await User.findById(task.assigneeId).lean();
            const updater = await User.findById(userId).lean();
            const newStatus = await Status.findById(newStatusId).lean();

            if (
              assignee &&
              updater &&
              newStatus &&
              assignee._id.toString() !== userId.toString()
            ) {
              const updaterName =
                updater.firstName && updater.lastName
                  ? `${updater.firstName} ${updater.lastName}`
                  : updater.userName;

              await createNotification({
                message: `${updaterName} changed status of task "${oldTask.name}" to "${newStatus.name}"`,
                type: "STATUS_CHANGE",
                recipientId: task.assigneeId,
                actorId: userIdObjectId,
                entityType: "TASK",
                entityId: id,
                createdBy: userIdObjectId,
              });
            }
          } catch (error) {
            console.warn("Failed to create status change notification:", error);
          }
        }
      }
    }

    // Populate and transform task
    const populatedTask = await Task.findById(id)
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .populate("statusId", "name color backgroundColor")
      .populate("importanceId", "name color backgroundColor")
      .lean();

    const transformedTask = transformTask(populatedTask);

    res.json({
      success: true,
      data: transformedTask,
      warnings: warnings.length > 0 ? warnings : null,
    });
  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update task",
      details: error.message,
    });
  }
};

/**
 * @desc    Delete task
 * @route   DELETE /api/tasks/:id
 * @access  Private
 */
exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const task = await Task.findById(id).lean();
    if (!task) {
      return res.status(404).json({
        success: false,
        error: "Task not found",
      });
    }
    const { Project, ProjectMember } = require("../models");
    const project = await Project.findById(task.projectId).lean();
    const membership = await ProjectMember.findOne({
      projectId: task.projectId,
      userId,
    }).lean();
    const isProjectManager = membership?.role === "project-manager";
    const isTaskCreator = task.createdBy?.toString() === userId.toString();
    if (
      !isProjectManager &&
      !isTaskCreator &&
      project?.createdBy?.toString() !== userId.toString()
    ) {
      return res.status(403).json({
        success: false,
        error: "You don't have permission to delete this task",
      });
    }

    await Task.findByIdAndDelete(id);

    // Remove subtasks recursively (1-level children) to avoid orphan records.
    const subTasks = await Task.find({ parentId: id }).select("_id").lean();
    const subTaskIds = subTasks.map((st) => st._id);
    if (subTaskIds.length > 0) {
      await Task.deleteMany({ _id: { $in: subTaskIds } });
      await TaskTag.deleteMany({ taskId: { $in: subTaskIds } });
      await TaskCoordinator.deleteMany({ taskId: { $in: subTaskIds } });
      await Comment.deleteMany({
        entityType: "TASK",
        entityId: { $in: subTaskIds },
      });
      await Attachment.deleteMany({
        entityType: "TASK",
        entityId: { $in: subTaskIds },
      });
    }

    // Delete related data
    await TaskTag.deleteMany({ taskId: id });
    await TaskCoordinator.deleteMany({ taskId: id });
    await Comment.deleteMany({ entityType: "TASK", entityId: id });
    await Attachment.deleteMany({ entityType: "TASK", entityId: id });

    res.json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete task",
    });
  }
};

/**
 * @desc    Add comment to task
 * @route   POST /api/tasks/:id/comments
 * @access  Private
 */
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Comment content is required",
      });
    }

    const comment = await Comment.create({
      content: content.trim(),
      userId,
      entityType: "TASK",
      entityId: id,
      createdBy: userId,
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate("userId", "userName email firstName lastName avatarUrl")
      .lean();

    // Check for mentions (@username) and create notifications
    try {
      const mentionRegex = /@(\w+)/g;
      const mentions = content.match(mentionRegex);

      if (mentions && mentions.length > 0) {
        const { createNotification } = require("./notificationController");
        const { User, Task } = require("../models");
        const task = await Task.findById(id).lean();
        const commenter = await User.findById(userId).lean();

        if (task && commenter) {
          const commenterName =
            commenter.firstName && commenter.lastName
              ? `${commenter.firstName} ${commenter.lastName}`
              : commenter.userName;

          const mongoose = require("mongoose");
          const userIdObjectId =
            typeof userId === "string"
              ? new mongoose.Types.ObjectId(userId)
              : userId;

          // Find mentioned users by username
          for (const mention of mentions) {
            const username = mention.substring(1); // Remove @
            const mentionedUser = await User.findOne({
              userName: username,
            }).lean();

            if (
              mentionedUser &&
              mentionedUser._id.toString() !== userId.toString()
            ) {
              await createNotification({
                message: `${commenterName} mentioned you in a comment on task: "${task.name}"`,
                type: "MENTION_COMMENT",
                recipientId: mentionedUser._id,
                actorId: userIdObjectId,
                entityType: "TASK",
                entityId: id,
                createdBy: userIdObjectId,
              });
            }
          }
        }
      }

      // Also notify task assignee if commenter is not the assignee
      const task = await Task.findById(id).lean();
      if (
        task &&
        task.assigneeId &&
        task.assigneeId.toString() !== userId.toString()
      ) {
        try {
          const { createNotification } = require("./notificationController");
          const { User } = require("../models");
          const commenter = await User.findById(userId).lean();
          const assignee = await User.findById(task.assigneeId).lean();

          if (commenter && assignee) {
            const commenterName =
              commenter.firstName && commenter.lastName
                ? `${commenter.firstName} ${commenter.lastName}`
                : commenter.userName;

            const mongoose = require("mongoose");
            const userIdObjectId =
              typeof userId === "string"
                ? new mongoose.Types.ObjectId(userId)
                : userId;

            await createNotification({
              message: `${commenterName} commented on your task: "${task.name}"`,
              type: "GENERAL",
              recipientId: task.assigneeId,
              actorId: userIdObjectId,
              entityType: "TASK",
              entityId: id,
              createdBy: userIdObjectId,
            });
          }
        } catch (error) {
          console.warn("Failed to create comment notification:", error);
        }
      }
    } catch (error) {
      console.warn("Failed to process mentions:", error);
      // Don't fail the request if notification creation fails
    }

    res.status(201).json({
      success: true,
      data: populatedComment,
    });
  } catch (error) {
    console.error("Add comment error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add comment",
    });
  }
};

/**
 * @desc    Get my tasks (assigned or coordinating)
 * @route   GET /api/tasks/my-tasks
 * @access  Private
 */
exports.getMyTasks = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get tasks where user is assignee
    const assignedTasks = await Task.find({ assigneeId: userId })
      .populate("statusId", "name color")
      .populate("importanceId", "name color")
      .populate("projectId", "name")
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .lean();

    // Get tasks where user is coordinator
    const coordinatingTaskIds = await TaskCoordinator.find({ userId })
      .distinct("taskId")
      .lean();

    const coordinatingTasks = await Task.find({
      _id: { $in: coordinatingTaskIds },
    })
      .populate("statusId", "name color")
      .populate("importanceId", "name color")
      .populate("projectId", "name")
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .lean();

    // Attach coordinators + tags so frontend can filter consistently.
    const allTasks = [...assignedTasks, ...coordinatingTasks];
    const taskIds = Array.from(
      new Set(
        allTasks.map((t) => t._id?.toString?.() || t._id).filter(Boolean),
      ),
    );

    if (taskIds.length > 0) {
      const [coordinatorRows, taskTagRows] = await Promise.all([
        TaskCoordinator.find({ taskId: { $in: taskIds } })
          .populate("userId", "userName email firstName lastName avatarUrl")
          .lean(),
        TaskTag.find({ taskId: { $in: taskIds } })
          .populate("tagId", "name color backgroundColor")
          .sort({ index: 1 })
          .lean(),
      ]);

      const coordinatorsByTaskId = new Map();
      for (const row of coordinatorRows) {
        const key = row.taskId?.toString?.() || row.taskId;
        if (!key) continue;
        if (!coordinatorsByTaskId.has(key)) coordinatorsByTaskId.set(key, []);
        coordinatorsByTaskId.get(key).push(row.userId);
      }

      const tagsByTaskId = new Map();
      for (const row of taskTagRows) {
        const key = row.taskId?.toString?.() || row.taskId;
        if (!key) continue;
        if (!tagsByTaskId.has(key)) tagsByTaskId.set(key, []);
        tagsByTaskId.get(key).push(row.tagId);
      }

      for (const t of assignedTasks) {
        const key = t._id?.toString?.() || t._id;
        t.coordinators = coordinatorsByTaskId.get(key) || [];
        t.tags = tagsByTaskId.get(key) || [];
      }

      for (const t of coordinatingTasks) {
        const key = t._id?.toString?.() || t._id;
        t.coordinators = coordinatorsByTaskId.get(key) || [];
        t.tags = tagsByTaskId.get(key) || [];
      }
    }

    // Transform tasks to frontend format
    const transformedAssigned = assignedTasks.map(transformTask);
    const transformedCoordinating = coordinatingTasks.map(transformTask);

    res.json({
      success: true,
      data: {
        assigned: transformedAssigned,
        coordinating: transformedCoordinating,
      },
    });
  } catch (error) {
    console.error("Get my tasks error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch tasks",
    });
  }
};

/**
 * @desc    Get tasks created by me
 * @route   GET /api/tasks/created-by-me
 * @access  Private
 */
exports.getCreatedByMe = async (req, res) => {
  try {
    const userId = req.user.id;

    const tasks = await Task.find({ createdBy: userId })
      .populate("statusId", "name color")
      .populate("assigneeId", "userName email firstName lastName avatarUrl")
      .populate("projectId", "name")
      .sort({ createdTime: -1 })
      .lean();

    // Attach coordinators + tags so frontend can filter consistently.
    const taskIds = tasks
      .map((t) => t._id?.toString?.() || t._id)
      .filter(Boolean);
    if (taskIds.length > 0) {
      const [coordinatorRows, taskTagRows] = await Promise.all([
        TaskCoordinator.find({ taskId: { $in: taskIds } })
          .populate("userId", "userName email firstName lastName avatarUrl")
          .lean(),
        TaskTag.find({ taskId: { $in: taskIds } })
          .populate("tagId", "name color backgroundColor")
          .sort({ index: 1 })
          .lean(),
      ]);

      const coordinatorsByTaskId = new Map();
      for (const row of coordinatorRows) {
        const key = row.taskId?.toString?.() || row.taskId;
        if (!key) continue;
        if (!coordinatorsByTaskId.has(key)) coordinatorsByTaskId.set(key, []);
        coordinatorsByTaskId.get(key).push(row.userId);
      }

      const tagsByTaskId = new Map();
      for (const row of taskTagRows) {
        const key = row.taskId?.toString?.() || row.taskId;
        if (!key) continue;
        if (!tagsByTaskId.has(key)) tagsByTaskId.set(key, []);
        tagsByTaskId.get(key).push(row.tagId);
      }

      for (const t of tasks) {
        const key = t._id?.toString?.() || t._id;
        t.coordinators = coordinatorsByTaskId.get(key) || [];
        t.tags = tagsByTaskId.get(key) || [];
      }
    }

    // Transform tasks to frontend format
    const transformedTasks = tasks.map(transformTask);

    res.json({
      success: true,
      data: transformedTasks,
    });
  } catch (error) {
    console.error("Get created tasks error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch tasks",
    });
  }
};

/**
 * @desc    Get task tags
 * @route   GET /api/tasks/:id/tags
 * @access  Private
 */
exports.getTags = async (req, res) => {
  try {
    const { id } = req.params;
    const { TaskTag, Tag } = require("../models");

    const taskTags = await TaskTag.find({ taskId: id })
      .populate("tagId")
      .sort({ index: 1 })
      .lean();

    const tags = taskTags.map((tt) => ({
      id: tt.tagId._id.toString(),
      name: tt.tagId.name,
      color: tt.tagId.color || "",
      backgroundColor: tt.tagId.backgroundColor || "",
      taskTagId: tt._id.toString(),
    }));

    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    console.error("Error fetching task tags:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch task tags",
    });
  }
};

/**
 * @desc    Add tag to task
 * @route   POST /api/tasks/:id/tags
 * @access  Private
 */
exports.addTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color, backgroundColor } = req.body;
    const userId = req.user.id || req.user._id;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: "Tag name is required",
      });
    }

    const { TaskTag, Tag, Task } = require("../models");
    const mongoose = require("mongoose");

    // Check if task exists
    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        error: "Task not found",
      });
    }

    // Find or create tag
    let tag = await Tag.findOne({ name: name.trim() });
    if (!tag) {
      tag = await Tag.create({
        name: name.trim(),
        color: color || "",
        backgroundColor: backgroundColor || "",
        createdBy: userId,
      });
    }

    // Check if tag is already added to task
    const existingTaskTag = await TaskTag.findOne({
      taskId: id,
      tagId: tag._id,
    });

    if (existingTaskTag) {
      return res.status(200).json({
        success: true,
        data: existingTaskTag,
      });
    }

    // Get max index for this task
    const maxIndexTaskTag = await TaskTag.findOne({ taskId: id })
      .sort({ index: -1 })
      .lean();
    const nextIndex = maxIndexTaskTag ? (maxIndexTaskTag.index || 0) + 1 : 0;

    // Add tag to task
    const taskTag = await TaskTag.create({
      taskId: id,
      tagId: tag._id,
      index: nextIndex,
      createdBy: userId,
    });

    const populatedTaskTag = await TaskTag.findById(taskTag._id)
      .populate("tagId")
      .lean();

    res.status(201).json({
      success: true,
      data: {
        id: populatedTaskTag.tagId._id.toString(),
        name: populatedTaskTag.tagId.name,
        color: populatedTaskTag.tagId.color || "",
        backgroundColor: populatedTaskTag.tagId.backgroundColor || "",
        taskTagId: populatedTaskTag._id.toString(),
      },
    });
  } catch (error) {
    console.error("Error adding tag:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add tag",
    });
  }
};

/**
 * @desc    Remove tag from task
 * @route   DELETE /api/tasks/:id/tags/:tagId
 * @access  Private
 */
exports.removeTag = async (req, res) => {
  try {
    const { id, tagId } = req.params;
    const { TaskTag } = require("../models");

    // Find task tag by taskId and tagId
    const taskTag = await TaskTag.findOneAndDelete({
      taskId: id,
      tagId: tagId,
    });

    if (!taskTag) {
      return res.status(404).json({
        success: false,
        error: "Tag not found in this task",
      });
    }

    res.json({
      success: true,
      message: "Tag removed successfully",
    });
  } catch (error) {
    console.error("Error removing tag:", error);
    res.status(500).json({
      success: false,
      error: "Failed to remove tag",
    });
  }
};
