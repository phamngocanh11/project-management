"use strict";

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middlewares/auth");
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
router.get("/", getProjects);
router.get("/:id", getProjectById);
router.post("/", createProject);
router.put("/:id", updateProject);
router.delete("/:id", deleteProject);

// Sub-projects
router.get("/:id/subprojects", getSubProjects);
router.post("/:id/subprojects", createSubProject);

// Member management
router.post("/:id/members", addMember);
router.delete("/:id/members/:userId", removeMember);

// Comments
router.post("/:id/comments", addComment);

// Tags
router.get("/:id/tags", getTags);
router.post("/:id/tags", addTag);
router.delete("/:id/tags/:tagId", removeTag);

// Status and Importance Groups
router.get("/:id/status-importance", getStatusAndImportanceGroups);

module.exports = router;
