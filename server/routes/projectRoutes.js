"use strict";

const express = require("express");
const router = express.Router();
const {
  requireAuth,
  requireWorkspaceRole,
  requireProjectRole,
  requireProjectMember,
} = require("../middlewares/auth");
const {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getSubProjects,
  createSubProject,
  addMember,
  removeMember,
  addComment,
  getTags,
  addTag,
  removeTag,
  getStatusAndImportanceGroups,
} = require("../controllers/projectController");

// All routes require authentication
router.use(requireAuth);

// Project CRUD
// NOTE: list requires workspace context; workspaceId expected in req.query.workspaceId
router.get(
  "/",
  requireWorkspaceRole(["workspace-member", "workspace-manager", "workspace-owner"]),
  getProjects
);
router.get("/:id", requireProjectMember, getProjectById);
router.post(
  "/",
  requireWorkspaceRole(["workspace-owner", "workspace-manager"]),
  createProject
);
router.put("/:id", requireProjectMember, updateProject);
router.delete("/:id", requireProjectMember, deleteProject);

// Sub-projects
router.get("/:id/subprojects", requireProjectMember, getSubProjects);
router.post("/:id/subprojects", requireProjectRole(["project-manager"]), createSubProject);

// Member management
router.post("/:id/members", requireProjectRole(["project-manager"]), addMember);
router.delete("/:id/members/:userId", requireProjectMember, removeMember);

// Comments
router.post("/:id/comments", requireProjectMember, addComment);

// Tags
router.get("/:id/tags", requireProjectMember, getTags);
router.post("/:id/tags", requireProjectRole(["project-manager"]), addTag);
router.delete("/:id/tags/:tagId", requireProjectRole(["project-manager"]), removeTag);

// Status and Importance Groups
router.get("/:id/status-importance", requireProjectMember, getStatusAndImportanceGroups);

module.exports = router;

