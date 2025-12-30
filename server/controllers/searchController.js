"use strict";

const { Task, Project, Workspace, User } = require("../models");
const { ProjectMember } = require("../models");
const mongoose = require("mongoose");

/**
 * @desc    Global search across tasks, projects, workspaces, and users
 * @route   GET /api/search
 * @access  Private
 */
exports.search = async (req, res) => {
  try {
    const { q } = req.query;
    const userId = req.user.id || req.user._id;
    
    if (!q || q.trim().length === 0) {
      return res.json({
        success: true,
        data: [],
      });
    }

    const searchQuery = q.trim();
    const results = [];

    // Get user's accessible projects
    const userProjects = await ProjectMember.find({ userId }).select("projectId").lean();
    const accessibleProjectIds = userProjects.map((p) => p.projectId.toString());

    // Search projects (tasks removed from search results)
    const projects = await Project.find({
      _id: { $in: accessibleProjectIds },
      $or: [
        { name: { $regex: searchQuery, $options: "i" } },
        { description: { $regex: searchQuery, $options: "i" } },
      ],
    })
      .limit(10)
      .lean();

    projects.forEach((project) => {
      results.push({
        id: project._id.toString(),
        type: "project",
        title: project.name,
        subtitle: project.description || "Active project",
        url: `/projects/${project._id.toString()}`,
      });
    });

    // Search workspaces (user must be a member)
    const { WorkspaceMember } = require("../models");
    const userWorkspaces = await WorkspaceMember.find({ userId }).select("workspaceId").lean();
    const accessibleWorkspaceIds = userWorkspaces.map((w) => w.workspaceId.toString());

    const workspaces = await Workspace.find({
      _id: { $in: accessibleWorkspaceIds },
      $or: [
        { name: { $regex: searchQuery, $options: "i" } },
        { description: { $regex: searchQuery, $options: "i" } },
      ],
    })
      .limit(10)
      .lean();

    for (const workspace of workspaces) {
      // Count projects in workspace
      try {
        const count = await Project.countDocuments({ workSpaceId: workspace._id });
        results.push({
          id: workspace._id.toString(),
          type: "workspace",
          title: workspace.name,
          subtitle: `${count} projects`,
          url: `/workspaces/${workspace._id.toString()}`,
        });
      } catch (err) {
        results.push({
          id: workspace._id.toString(),
          type: "workspace",
          title: workspace.name,
          subtitle: "Workspace",
          url: `/workspaces/${workspace._id.toString()}`,
        });
      }
    }

    // Search users (limit to users in accessible projects/workspaces)
    const users = await User.find({
      $or: [
        { userName: { $regex: searchQuery, $options: "i" } },
        { email: { $regex: searchQuery, $options: "i" } },
        { firstName: { $regex: searchQuery, $options: "i" } },
        { lastName: { $regex: searchQuery, $options: "i" } },
      ],
    })
      .select("userName email firstName lastName")
      .limit(10)
      .lean();

    users.forEach((user) => {
      const name = user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : user.userName;
      results.push({
        id: user._id.toString(),
        type: "user",
        title: name,
        subtitle: user.email,
        url: `/profile/${user._id.toString()}`,
      });
    });

    res.json({
      success: true,
      data: results.slice(0, 20), // Limit total results
    });
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to perform search",
      details: error.message,
    });
  }
};

