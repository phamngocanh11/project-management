"use strict";

const { TaskCoordinator } = require("../models");

/**
 * @desc    Get coordinators for a task
 * @route   GET /api/tasks/:taskId/coordinators
 * @access  Private
 */
exports.getCoordinators = async (req, res) => {
  try {
    const { taskId } = req.params;

    const coordinators = await TaskCoordinator.find({ taskId })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .sort({ index: 1 });

    res.json({
      success: true,
      data: coordinators,
    });
  } catch (error) {
    console.error("Get coordinators error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch coordinators",
    });
  }
};

/**
 * @desc    Add coordinator to task
 * @route   POST /api/tasks/:taskId/coordinators
 * @access  Private
 */
exports.addCoordinator = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: "userId is required",
      });
    }

    // Check if coordinator already exists
    const existing = await TaskCoordinator.findOne({ taskId, userId });
    if (existing) {
      return res.status(200).json({
        success: true,
        data: existing,
      });
    }

    // Enforce schedule overlap rule (day granularity, inclusive):
    // A user cannot be involved (assignee or coordinator) in overlapping tasks
    // within the same project.
    const Task = require("../models/Task");

    const task = await Task.findById(taskId).lean();
    if (!task) {
      return res.status(404).json({ success: false, error: "Task not found" });
    }

    const toUTCStartMs = (value) => {
      if (value === null || value === undefined || value === "") return null;
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return null;
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    };

    const candidateEndMs = toUTCStartMs(task.endDate);
    const candidateStartMs = toUTCStartMs(
      task.startDate !== null && task.startDate !== undefined ? task.startDate : task.endDate
    );

    if (candidateEndMs !== null && candidateStartMs !== null) {
      const assignedTasks = await Task.find(
        {
          projectId: task.projectId,
          assigneeId: userId,
          endDate: { $ne: null },
          _id: { $ne: taskId },
        },
        { name: 1, startDate: 1, endDate: 1 }
      ).lean();

      const coordinatingTaskIds = await TaskCoordinator.find(
        {
          userId,
          taskId: { $ne: taskId },
        },
        { taskId: 1 }
      ).distinct("taskId");

      const coordinatedTasks =
        coordinatingTaskIds && coordinatingTaskIds.length > 0
          ? await Task.find(
              {
                projectId: task.projectId,
                _id: { $in: coordinatingTaskIds },
                endDate: { $ne: null },
              },
              { name: 1, startDate: 1, endDate: 1 }
            ).lean()
          : [];

      const allRelatedTasks = [...assignedTasks, ...coordinatedTasks];
      const dedupedById = new Map(
        allRelatedTasks.map((t) => [t._id?.toString?.() || t._id, t])
      );

      const overlaps = Array.from(dedupedById.values()).find((t) => {
        const existingEndMs = toUTCStartMs(t.endDate);
        const existingStartMs = toUTCStartMs(
          t.startDate !== null && t.startDate !== undefined ? t.startDate : t.endDate
        );
        if (existingEndMs === null || existingStartMs === null) return false;
        return candidateStartMs <= existingEndMs && candidateEndMs >= existingStartMs;
      });

      if (overlaps) {
        return res.status(409).json({
          success: false,
          error:
            "Task schedule overlaps with another task assigned/coordinated to this user for the selected dates.",
          details: {
            conflictingTaskName: overlaps.name,
          },
        });
      }
    }

    // Get current max index
    const maxCoordinator = await TaskCoordinator.findOne({ taskId }).sort({
      index: -1,
    });
    const nextIndex = maxCoordinator ? maxCoordinator.index + 1 : 0;

    // Create coordinator
    const coordinator = await TaskCoordinator.create({
      taskId,
      userId,
      index: nextIndex,
      createdBy: req.user._id,
    });

    // Populate user data
    await coordinator.populate("userId", "userName email firstName lastName avatarUrl");

    res.status(201).json({
      success: true,
      data: coordinator,
    });
  } catch (error) {
    console.error("Add coordinator error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add coordinator",
    });
  }
};

/**
 * @desc    Remove coordinator from task
 * @route   DELETE /api/tasks/:taskId/coordinators/:userId
 * @access  Private
 */
exports.removeCoordinator = async (req, res) => {
  try {
    const { taskId, userId } = req.params;

    const coordinator = await TaskCoordinator.findOneAndDelete({
      taskId,
      userId,
    });

    if (!coordinator) {
      return res.status(404).json({
        success: false,
        error: "Coordinator not found",
      });
    }

    res.json({
      success: true,
      message: "Coordinator removed successfully",
    });
  } catch (error) {
    console.error("Remove coordinator error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to remove coordinator",
    });
  }
};

/**
 * @desc    Reorder coordinators
 * @route   PUT /api/tasks/:taskId/coordinators/reorder
 * @access  Private
 */
exports.reorderCoordinators = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { coordinatorIds } = req.body; // Array of coordinator IDs in new order

    if (!Array.isArray(coordinatorIds)) {
      return res.status(400).json({
        success: false,
        error: "coordinatorIds must be an array",
      });
    }

    // Update index for each coordinator
    const updatePromises = coordinatorIds.map((userId, index) =>
      TaskCoordinator.findOneAndUpdate(
        { taskId, userId },
        { index },
        { new: true }
      )
    );

    await Promise.all(updatePromises);

    const coordinators = await TaskCoordinator.find({ taskId })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .sort({ index: 1 });

    res.json({
      success: true,
      data: coordinators,
    });
  } catch (error) {
    console.error("Reorder coordinators error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to reorder coordinators",
    });
  }
};
