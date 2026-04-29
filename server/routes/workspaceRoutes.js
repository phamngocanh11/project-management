"use strict";

const express = require("express");
const router = express.Router();
const {
  requireAuth,
  requireWorkspaceRole,
  requireWorkspaceMember,
} = require("../middlewares/auth");
const {
  getWorkspaces,
  getWorkspaceById,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  addMember,
  removeMember,
  getWorkspaceProjects,
} = require("../controllers/workspaceController");

// All routes require authentication
router.use(requireAuth);

// Workspace CRUD
router.get("/", getWorkspaces);
router.get("/:id", requireWorkspaceMember, getWorkspaceById);
router.post("/", createWorkspace);
router.put(
  "/:id",
  requireWorkspaceRole(["workspace-owner", "workspace-manager"]),
  updateWorkspace
);
router.delete(
  "/:id",
  requireWorkspaceRole(["workspace-owner"]),
  deleteWorkspace
);

// Projects in workspace
router.get("/:id/projects", requireWorkspaceMember, getWorkspaceProjects);

// Member management
router.post(
  "/:id/members",
  requireWorkspaceRole(["workspace-owner"]),
  addMember
);
router.delete(
  "/:id/members/:userId",
  requireWorkspaceRole(["workspace-owner"]),
  removeMember
);

module.exports = router;

