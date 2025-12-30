"use strict";

const { TaskCoordinator, User } = require("../models");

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
      return res.status(400).json({
        success: false,
        error: "User is already a coordinator",
      });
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
