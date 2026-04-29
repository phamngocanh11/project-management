"use strict";

const jwt = require("jsonwebtoken");
const models = require("../models");
const { User, WorkspaceMember, ProjectMember, Project } = models;

exports.requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).lean();
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    req.user = {
      id: user._id,
      _id: user._id,
      userName: user.userName,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
    };
    return next();
  } catch (_err) {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

// role check at workspace level
exports.requireWorkspaceRole = (roles) => {
  return async (req, res, next) => {
    try {
      const workspaceId =
        req.params.workspaceId ||
        req.params.id ||
        req.body.workspaceId ||
        req.query.workspaceId;
      if (!workspaceId) {
        return res.status(400).json({ message: "workspaceId is required" });
      }
      const membership = await WorkspaceMember.findOne({
        workspaceId,
        userId: req.user.id,
      }).lean();
      if (
        !membership ||
        (roles && roles.length > 0 && !roles.includes(membership.role))
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }
      return next();
    } catch (_err) {
      return res.status(403).json({ message: "Forbidden" });
    }
  };
};

// convenience: workspace member with any role
exports.requireWorkspaceMember = exports.requireWorkspaceRole([]);

// role check at project level
exports.requireProjectRole = (roles) => {
  return async (req, res, next) => {
    try {
      const projectId =
        req.params.projectId ||
        req.params.id ||
        req.body.projectId ||
        req.query.projectId;
      if (!projectId) {
        return res.status(400).json({ message: "projectId is required" });
      }
      const membership = await ProjectMember.findOne({
        projectId,
        userId: req.user.id,
      }).lean();
      if (
        !membership ||
        (roles && roles.length > 0 && !roles.includes(membership.role))
      ) {
        return res.status(403).json({ message: "Forbidden" });
      }
      return next();
    } catch (_err) {
      return res.status(403).json({ message: "Forbidden" });
    }
  };
};

// convenience: project member with any role
exports.requireProjectMember = exports.requireProjectRole([]);

/**
 * For endpoints that only know projectId (typically via query/body) but are
 * conceptually \"read-only\" (e.g. list tasks), we allow access if the user is
 * either a member of the project OR a member of the workspace that owns that
 * project. This matches the UX expectation that any workspace member can view
 * tasks in that workspace, while stricter operations still rely on
 * requireProjectRole/requireWorkspaceRole.
 */
exports.requireProjectOrWorkspaceMemberByProjectId = async (req, res, next) => {
  try {
    const projectId =
      (req.params && req.params.projectId) ||
      (req.params && req.params.id) ||
      (req.body && req.body.projectId) ||
      (req.query && req.query.projectId);

    if (!projectId) {
      return res.status(400).json({ message: "projectId is required" });
    }

    // First, see if the user is a direct project member.
    const projectMembership = await ProjectMember.findOne({
      projectId,
      userId: req.user.id,
    }).lean();

    if (projectMembership) {
      return next();
    }

    // Fallback: load project -> workspace, then check workspace membership.
    const project = await Project.findById(projectId).lean();
    if (!project || !project.workSpaceId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const workspaceMembership = await WorkspaceMember.findOne({
      workspaceId: project.workSpaceId,
      userId: req.user.id,
    }).lean();

    if (!workspaceMembership) {
      return res.status(403).json({ message: "Forbidden" });
    }

    return next();
  } catch (err) {
    console.error(
      "ERROR in requireProjectOrWorkspaceMemberByProjectId:",
      err.message,
    );
    return res.status(403).json({ message: "Forbidden" });
  }
};

/**
 * CRITICAL SECURITY: Check if user has access to a specific task.
 * User must be either:
 * 1. Project member of the task's project, OR
 * 2. Workspace member of the project's workspace
 *
 * This middleware loads the task, checks permissions, and attaches task to req.task
 */
exports.requireTaskAccess = async (req, res, next) => {
  try {
    const taskId = req.params.id || req.params.taskId;

    if (!taskId) {
      return res.status(400).json({ message: "taskId is required" });
    }

    const { Task } = require("../models");
    const task = await Task.findById(taskId).lean();

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Check if user is a project member
    const projectMembership = await ProjectMember.findOne({
      projectId: task.projectId,
      userId: req.user.id,
    }).lean();

    if (projectMembership) {
      req.task = task; // Attach task to request for controller use
      req.projectMembership = projectMembership; // Attach membership for role checks
      return next();
    }

    // Fallback: Check workspace membership
    const project = await Project.findById(task.projectId).lean();
    if (!project || !project.workSpaceId) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const workspaceMembership = await WorkspaceMember.findOne({
      workspaceId: project.workSpaceId,
      userId: req.user.id,
    }).lean();

    if (!workspaceMembership) {
      return res.status(403).json({ message: "Forbidden" });
    }

    req.task = task; // Attach task to request
    req.workspaceMembership = workspaceMembership; // Attach workspace membership
    return next();
  } catch (_err) {
    return res.status(403).json({ message: "Forbidden" });
  }
};
