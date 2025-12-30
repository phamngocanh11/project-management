"use strict";

const Workspace = require("../models/Workspace");
const WorkspaceMember = require("../models/WorkspaceMember");
const User = require("../models/User");
const { transformWorkspace, transformWorkspaceMember, transformUser, transformProject } = require("../utils/transformData");

/**
 * @desc    Get all workspaces for current user
 * @route   GET /api/workspaces
 * @access  Private
 */
exports.getWorkspaces = async (req, res) => {
  try {
    const userId = req.user.id;
    const { Project } = require("../models");
    const mongoose = require("mongoose");

    // Ensure userId is ObjectId for query
    const userIdObj = mongoose.Types.ObjectId.isValid(userId) 
      ? new mongoose.Types.ObjectId(userId) 
      : userId;

    // Find all workspaces where user is a member
    const workspaceMembers = await WorkspaceMember.find({ userId: userIdObj })
      .populate({
        path: "workspaceId",
        select: "name description createdTime modifiedTime createdBy",
        populate: {
          path: "createdBy",
          select: "userName email firstName lastName avatarUrl",
        },
      })
      .lean();

    // Transform workspaces to frontend format and add counts
    const workspaces = await Promise.all(
      workspaceMembers.map(async (wm) => {
        if (!wm.workspaceId) return null;
        
        const workspace = transformWorkspace(wm.workspaceId);
        if (workspace) {
          // Add user's role in this workspace
          workspace.userRole = wm.role;
          
          // Get projects count
          const projectsCount = await Project.countDocuments({ workSpaceId: wm.workspaceId._id });
          workspace.projects = Array(projectsCount).fill(null); // Just for length
          
          // Get members count
          const membersCount = await WorkspaceMember.countDocuments({ workspaceId: wm.workspaceId._id });
          workspace.members = Array(membersCount).fill(null); // Just for length
        }
        return workspace;
      })
    );

    res.json({
      success: true,
      data: workspaces.filter(Boolean),
    });
  } catch (error) {
    console.error("Get workspaces error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch workspaces",
    });
  }
};

/**
 * @desc    Get workspace by ID with members and projects
 * @route   GET /api/workspaces/:id
 * @access  Private
 */
exports.getWorkspaceById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if user is member of this workspace
    const membership = await WorkspaceMember.findOne({
      workspaceId: id,
      userId,
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: "You don't have access to this workspace",
      });
    }

    const workspace = await Workspace.findById(id)
      .populate("createdBy", "userName email firstName lastName avatarUrl")
      .lean();

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
      });
    }

    // Get all members
    const members = await WorkspaceMember.find({ workspaceId: id })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .lean();

    // Transform workspace and members
    const transformedWorkspace = transformWorkspace(workspace);
    if (transformedWorkspace) {
      transformedWorkspace.members = members.map(transformWorkspaceMember);
    }

    res.json({
      success: true,
      data: transformedWorkspace,
    });
  } catch (error) {
    console.error("Get workspace error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch workspace",
    });
  }
};

/**
 * @desc    Create new workspace
 * @route   POST /api/workspaces
 * @access  Private
 */
exports.createWorkspace = async (req, res) => {
  try {
    const { name, description } = req.body;
    const userId = req.user.id;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Workspace name is required",
      });
    }

    // Create workspace
    const workspace = await Workspace.create({
      name: name.trim(),
      description: description || "",
      createdBy: userId,
      modifiedBy: userId,
    });

    // Add creator as workspace owner
    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId,
      role: "workspace-owner", // Creator is the owner
      createdBy: userId,
    });

    // Populate and transform workspace
    const populatedWorkspace = await Workspace.findById(workspace._id)
      .populate("createdBy", "userName email firstName lastName avatarUrl")
      .lean();

    const transformedWorkspace = transformWorkspace(populatedWorkspace);

    res.status(201).json({
      success: true,
      data: transformedWorkspace,
    });
  } catch (error) {
    console.error("Create workspace error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create workspace",
    });
  }
};

/**
 * @desc    Update workspace
 * @route   PUT /api/workspaces/:id
 * @access  Private (Admin only)
 */
exports.updateWorkspace = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const userId = req.user.id;

    // TODO: Check if user is admin of this workspace

    const workspace = await Workspace.findByIdAndUpdate(
      id,
      {
        name,
        description,
        modifiedBy: userId,
        modifiedTime: new Date(),
      },
      { new: true, runValidators: true }
    );

    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
      });
    }

    // Populate and transform workspace
    const populatedWorkspace = await Workspace.findById(id)
      .populate("createdBy", "userName email firstName lastName avatarUrl")
      .lean();

    const transformedWorkspace = transformWorkspace(populatedWorkspace);

    res.json({
      success: true,
      data: transformedWorkspace,
    });
  } catch (error) {
    console.error("Update workspace error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update workspace",
    });
  }
};

/**
 * @desc    Delete workspace
 * @route   DELETE /api/workspaces/:id
 * @access  Private (Admin only)
 */
exports.deleteWorkspace = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id;

    // Check if workspace exists and user is owner
    const workspace = await Workspace.findById(id).lean();
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
      });
    }

    const isOwner = workspace.createdBy?.toString() === currentUserId?.toString() ||
                     workspace.owner?.toString() === currentUserId?.toString();
    
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        error: "Only workspace owner can delete workspace",
      });
    }

    // Delete all workspace members
    await WorkspaceMember.deleteMany({ workspaceId: id });

    // Delete workspace
    await Workspace.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "Workspace deleted successfully",
    });
  } catch (error) {
    console.error("Delete workspace error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete workspace",
    });
  }
};

/**
 * @desc    Add member to workspace
 * @route   POST /api/workspaces/:id/members
 * @access  Private (Admin only)
 */
exports.addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId: newUserId, roleId, role } = req.body;
    const currentUserId = req.user.id;

    // Check if current user is workspace owner (creator)
    const workspace = await Workspace.findById(id).lean();
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
      });
    }

    const isOwner = workspace.createdBy?.toString() === currentUserId?.toString() ||
                     workspace.owner?.toString() === currentUserId?.toString();
    
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        error: "Only workspace owner can invite members",
      });
    }

    // Use role from request body, or roleId if role is not provided, or default to "workspace-member"
    const memberRole = role || roleId || "workspace-member";

    // Validate role
    const validRoles = ["workspace-owner", "workspace-manager", "workspace-member"];
    if (!validRoles.includes(memberRole)) {
      return res.status(400).json({
        success: false,
        error: "Invalid role. Must be one of: workspace-owner, workspace-manager, workspace-member",
      });
    }

    // Check if user already member
    const existingMember = await WorkspaceMember.findOne({
      workspaceId: id,
      userId: newUserId,
    });

    if (existingMember) {
      return res.status(400).json({
        success: false,
        error: "User is already a member",
      });
    }

    // Ensure userIds are ObjectId
    const mongoose = require("mongoose");
    const userIdObj = mongoose.Types.ObjectId.isValid(newUserId) 
      ? new mongoose.Types.ObjectId(newUserId) 
      : newUserId;
    const workspaceIdObj = mongoose.Types.ObjectId.isValid(id) 
      ? new mongoose.Types.ObjectId(id) 
      : id;
    const createdByObj = mongoose.Types.ObjectId.isValid(currentUserId) 
      ? new mongoose.Types.ObjectId(currentUserId) 
      : currentUserId;

    const member = await WorkspaceMember.create({
      workspaceId: workspaceIdObj,
      userId: userIdObj,
      role: memberRole,
      createdBy: createdByObj,
    });

    // Populate user info for response
    const populatedMember = await WorkspaceMember.findById(member._id)
      .populate("userId", "userName email firstName lastName avatarUrl")
      .lean();

    // Transform member for response
    const transformedMember = transformWorkspaceMember(populatedMember);

    // Create notification for new member
    try {
      const { createNotification } = require("./notificationController");
      const { User, Workspace } = require("../models");
      const inviter = await User.findById(currentUserId).lean();
      const workspace = await Workspace.findById(id).lean();
      
      console.log("🔔 Creating workspace member notification:", {
        inviter: inviter ? inviter.userName : "not found",
        workspace: workspace ? workspace.name : "not found",
        newUserId: newUserId.toString(),
        currentUserId: currentUserId.toString(),
        isSameUser: newUserId.toString() === currentUserId.toString(),
      });
      
      if (inviter && workspace && newUserId.toString() !== currentUserId.toString()) {
        const inviterName = inviter.firstName && inviter.lastName 
          ? `${inviter.firstName} ${inviter.lastName}` 
          : inviter.userName;
        
        const notification = await createNotification({
          message: `${inviterName} added you to workspace: "${workspace.name}"`,
          type: "GENERAL",
          recipientId: newUserId,
          actorId: currentUserId,
          entityType: "WORKSPACE",
          entityId: id,
          createdBy: currentUserId,
        });
        
        console.log("✅ Workspace member notification created:", notification._id);
      } else {
        console.log("⚠️ Skipping notification:", {
          hasInviter: !!inviter,
          hasWorkspace: !!workspace,
          isSameUser: newUserId.toString() === currentUserId.toString(),
        });
      }
    } catch (error) {
      console.error("❌ Failed to create workspace member notification:", error);
      // Don't fail the request if notification creation fails
    }

    res.status(201).json({
      success: true,
      data: transformedMember,
    });
  } catch (error) {
    console.error("Add member error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add member",
      details: error.message,
    });
  }
};

/**
 * @desc    Remove member from workspace
 * @route   DELETE /api/workspaces/:id/members/:userId
 * @access  Private (Admin only)
 */
exports.removeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const currentUserId = req.user.id;

    // Check if workspace exists
    const workspace = await Workspace.findById(id).lean();
      
    if (!workspace) {
      return res.status(404).json({
        success: false,
        error: "Workspace not found",
      });
    }

    // Get owner ID - workspace.createdBy can be ObjectId or populated object
    let ownerId;
    if (workspace.createdBy) {
      if (typeof workspace.createdBy === 'object') {
        ownerId = workspace.createdBy._id?.toString() || workspace.createdBy.id?.toString();
      } else {
        ownerId = workspace.createdBy.toString();
      }
    }
    
    const isOwner = ownerId === currentUserId?.toString();
    const isRemovingSelf = userId === currentUserId?.toString();

    console.log('Remove member check:', {
      workspaceId: id,
      userId,
      currentUserId,
      ownerId,
      isOwner,
      isRemovingSelf,
    });

    // OWNER can remove others, MEMBER can only remove self (leave)
    if (!isRemovingSelf && !isOwner) {
      return res.status(403).json({
        success: false,
        error: "Only workspace owner can remove other members",
      });
    }

    // If owner is trying to remove self, they must transfer ownership first
    if (isRemovingSelf && isOwner) {
      return res.status(403).json({
        success: false,
        error: "Workspace owner must transfer ownership before leaving",
      });
    }

    await WorkspaceMember.deleteOne({
      workspaceId: id,
      userId,
    });

    res.json({
      success: true,
      message: "Member removed successfully",
    });
  } catch (error) {
    console.error("Remove member error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to remove member",
      details: error.message,
    });
  }
};

/**
 * @desc    Get all projects in workspace
 * @route   GET /api/workspaces/:id/projects
 * @access  Private
 */
exports.getWorkspaceProjects = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if user is member of this workspace
    const membership = await WorkspaceMember.findOne({
      workspaceId: id,
      userId,
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: "You don't have access to this workspace",
      });
    }

    const { Project, Task, ProjectMember } = require("../models");
    const projects = await Project.find({ workSpaceId: id })
      .populate("statusId")
      .populate("createdBy", "userName email firstName lastName")
      .sort({ createdTime: -1 })
      .lean();

    // Transform projects and add counts
    const transformedProjects = await Promise.all(
      projects.map(async (project) => {
        const transformed = transformProject(project);
        if (transformed) {
          // Get tasks count
          const tasksCount = await Task.countDocuments({ projectId: project._id });
          transformed.tasks = Array(tasksCount).fill(null); // Just for length
          
          // Get members count
          const membersCount = await ProjectMember.countDocuments({ projectId: project._id });
          transformed.members = Array(membersCount).fill(null); // Just for length
        }
        return transformed;
      })
    );

    res.json({
      success: true,
      data: transformedProjects.filter(Boolean),
    });
  } catch (error) {
    console.error("Get workspace projects error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch projects",
    });
  }
};
