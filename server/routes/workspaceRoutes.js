"use strict";

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middlewares/auth");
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
router.get("/:id", getWorkspaceById);
router.post("/", createWorkspace);
router.put("/:id", updateWorkspace);
router.delete("/:id", deleteWorkspace);

// Projects in workspace
router.get("/:id/projects", getWorkspaceProjects);

// Member management
router.post("/:id/members", addMember);
router.delete("/:id/members/:userId", removeMember);

module.exports = router;
