"use strict";

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middlewares/auth");
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  getMyTasks,
  getCreatedByMe,
  getTags,
  addTag,
  removeTag,
} = require("../controllers/taskController");

// All routes require authentication
router.use(requireAuth);

// Special queries (must be before /:id route)
router.get("/my-tasks", getMyTasks);
router.get("/created-by-me", getCreatedByMe);

// Task CRUD
router.get("/", getTasks);
router.get("/:id", getTaskById);
router.post("/", createTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

// Comments
router.post("/:id/comments", addComment);

// Tags
router.get("/:id/tags", getTags);
router.post("/:id/tags", addTag);
router.delete("/:id/tags/:tagId", removeTag);

// Coordinators
const {
  getCoordinators,
  addCoordinator,
  removeCoordinator,
  reorderCoordinators,
} = require("../controllers/coordinatorController");

router.get("/:taskId/coordinators", getCoordinators);
router.post("/:taskId/coordinators", addCoordinator);
router.delete("/:taskId/coordinators/:userId", removeCoordinator);
router.put("/:taskId/coordinators/reorder", reorderCoordinators);

module.exports = router;
