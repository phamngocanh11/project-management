"use strict";

const express = require("express");
const router = express.Router();
const {
  requireAuth,
  requireProjectRole,
  requireProjectMember,
  requireProjectOrWorkspaceMemberByProjectId,
  requireTaskAccess,
} = require("../middlewares/auth");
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
// NOTE: list requires projectId; allow project member OR workspace member of that project.
router.get("/", requireProjectOrWorkspaceMemberByProjectId, getTasks);
router.post("/", requireProjectRole(["project-member", "project-manager"]), createTask);

// SECURITY: All task-specific routes MUST check task access
// requireTaskAccess middleware ensures user is project/workspace member
router.get("/:id", requireTaskAccess, getTaskById);
router.put("/:id", requireTaskAccess, updateTask);
router.delete("/:id", requireTaskAccess, deleteTask);

// Comments - require task access
router.post("/:id/comments", requireTaskAccess, addComment);

// Tags - require task access
router.get("/:id/tags", requireTaskAccess, getTags);
router.post("/:id/tags", requireTaskAccess, addTag);
router.delete("/:id/tags/:tagId", requireTaskAccess, removeTag);

// Coordinators - require task access
const {
  getCoordinators,
  addCoordinator,
  removeCoordinator,
  reorderCoordinators,
} = require("../controllers/coordinatorController");

router.get("/:taskId/coordinators", requireTaskAccess, getCoordinators);
router.post("/:taskId/coordinators", requireTaskAccess, addCoordinator);
router.delete("/:taskId/coordinators/:userId", requireTaskAccess, removeCoordinator);
router.put("/:taskId/coordinators/reorder", requireTaskAccess, reorderCoordinators);

module.exports = router;

