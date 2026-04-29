"use strict";

const { Project, ProjectMember, User } = require("../models");
const {
  transformProject,
  transformProjectMember,
} = require("../utils/transformData");

// Get all projects (optionally filtered by workspace)
exports.getProjects = async (req, res) => {
  try {
    const { workspaceId } = req.query;
    const query = workspaceId ? { workSpaceId: workspaceId } : {};
    const { Task } = require("../models");

    const projects = await Project.find(query)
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
          const tasksCount = await Task.countDocuments({
            projectId: project._id,
          });
          transformed.tasks = Array(tasksCount).fill(null);

          // Get members count
          const membersCount = await ProjectMember.countDocuments({
            projectId: project._id,
          });
          transformed.members = Array(membersCount).fill(null);
        }
        return transformed;
      }),
    );

    res.json({
      success: true,
      data: transformedProjects.filter(Boolean),
    });
  } catch (error) {
    console.error("Error fetching projects:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch projects",
    });
  }
};

// Get project by ID with members
exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Validate MongoDB ObjectId format (24 hex characters)
    if (!id || typeof id !== "string" || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        error:
          "Invalid project ID format. Expected MongoDB ObjectId (24 hex characters).",
      });
    }

    const project = await Project.findById(id)
      .populate("statusId")
      .populate("workSpaceId")
      .populate("createdBy", "userName email firstName lastName")
      .lean();

    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Get project members
    const members = await ProjectMember.find({ projectId: id })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .lean();

    // Get comments for project
    const { Comment } = require("../models");
    const comments = await Comment.find({
      entityType: "PROJECT",
      entityId: id,
    })
      .populate("userId", "userName email firstName lastName avatarUrl")
      .sort({ createdTime: -1 })
      .lean();

    // Get attachments for project
    const { Attachment } = require("../models");
    const attachments = await Attachment.find({
      entityType: "PROJECT",
      entityId: id,
    })
      .populate("uploaderId", "userName email firstName lastName avatarUrl")
      .sort({ uploadTime: -1 })
      .lean();

    // Transform project and members
    const transformedProject = transformProject(project);
    if (!transformedProject) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    transformedProject.members = members
      .map(transformProjectMember)
      .filter(Boolean);

    // Add user's role in this project for frontend permissions
    const userMembership = members.find(
      (m) => m.userId._id?.toString() === userId.toString(),
    );
    if (userMembership) {
      transformedProject.userRole = userMembership.role;
    } else {
      // Fallback: check workspace membership
      const { WorkspaceMember } = require("../models");
      const workspaceMembership = await WorkspaceMember.findOne({
        workspaceId: project.workSpaceId,
        userId,
      }).lean();
      if (workspaceMembership) {
        transformedProject.userRole = workspaceMembership.role;
      }
    }

    const { transformUser } = require("../utils/transformData");
    transformedProject.comments = comments.map((c) => ({
      id: c._id.toString(),
      userId: c.userId._id?.toString() || c.userId.id,
      user: transformUser(c.userId),
      content: c.content,
      createdAt: c.createdTime,
    }));
    transformedProject.attachments = attachments.map((a) => ({
      id: a._id.toString(),
      name: a.fileName,
      type: a.fileType,
      size: 0, // Size not stored in model
      uploadedBy: a.uploaderId._id?.toString() || a.uploaderId.id,
      user: transformUser(a.uploaderId),
      uploadedAt: a.uploadTime,
      url: a.fileUrl,
    }));

    res.json({
      success: true,
      data: transformedProject,
    });
  } catch (error) {
    console.error("Error fetching project:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch project",
      details: error.message,
    });
  }
};

// Create new project
exports.createProject = async (req, res) => {
  try {
    const {
      name,
      description,
      workspaceId,
      statusId,
      taskGroupStatusId,
      projectGroupStatusId,
      groupImportanceId,
      members,
    } = req.body;
    const userId = req.user.id || req.user._id;

    if (!name || !workspaceId) {
      return res.status(400).json({
        success: false,
        error: "Name and workspaceId are required",
      });
    }

    // 🔐 SECURITY: Check if creator is a WorkspaceMember
    const { WorkspaceMember } = require("../models");
    const creatorWorkspaceMembership = await WorkspaceMember.findOne({
      workspaceId: workspaceId,
      userId: userId,
    }).lean();

    if (!creatorWorkspaceMembership) {
      return res.status(403).json({
        success: false,
        error: "You must be a member of this workspace to create projects",
      });
    }

    // Get or create default group statuses and importance if not provided
    const { GroupStatus, GroupImportance } = require("../models");

    let taskGroupStatus = taskGroupStatusId;
    let projectGroupStatus = projectGroupStatusId;
    let groupImportance = groupImportanceId;

    // Create default task group status if not provided
    if (!taskGroupStatus) {
      let defaultTaskGroup = await GroupStatus.findOne({
        name: "Default Task Status",
      });
      if (!defaultTaskGroup) {
        defaultTaskGroup = await GroupStatus.create({
          name: "Default Task Status",
          color: "#3b82f6",
          backgroundColor: "#dbeafe",
          createdBy: userId,
        });
      }
      taskGroupStatus = defaultTaskGroup._id;
    }

    // Create default project group status if not provided
    if (!projectGroupStatus) {
      let defaultProjectGroup = await GroupStatus.findOne({
        name: "Default Project Status",
      });
      if (!defaultProjectGroup) {
        defaultProjectGroup = await GroupStatus.create({
          name: "Default Project Status",
          color: "#10b981",
          backgroundColor: "#d1fae5",
          createdBy: userId,
        });
      }
      projectGroupStatus = defaultProjectGroup._id;
    }

    // Create default importance group if not provided
    if (!groupImportance) {
      let defaultImportance = await GroupImportance.findOne({
        name: "Default Importance",
      });
      if (!defaultImportance) {
        defaultImportance = await GroupImportance.create({
          name: "Default Importance",
          createdBy: userId,
        });
      }
      groupImportance = defaultImportance._id;
    }

    // Create the project
    const project = await Project.create({
      name,
      description,
      workSpaceId: workspaceId,
      statusId,
      taskGroupStatusId: taskGroupStatus,
      projectGroupStatusId: projectGroupStatus,
      groupImportanceId: groupImportance,
      createdBy: userId,
    });

    // Step 1: Add creator as project manager (automatic)
    await ProjectMember.create({
      projectId: project._id,
      userId: userId,
      role: "project-manager",
      createdBy: userId,
    });

    // Step 2: Add other members (if provided) - WITH VALIDATION
    if (members && Array.isArray(members) && members.length > 0) {
      const mongoose = require("mongoose");

      for (const memberId of members) {
        // 🔐 SECURITY: Verify member is a WorkspaceMember first!
        const isMemberOfWorkspace = await WorkspaceMember.findOne({
          workspaceId: workspaceId,
          userId: memberId,
        }).lean();

        if (!isMemberOfWorkspace) {
          // Skip members not in workspace (don't fail, just warn)
          console.warn(
            `User ${memberId} is not a member of workspace ${workspaceId}, skipping`,
          );
          continue;
        }

        // Check if already a project member
        const existingMember = await ProjectMember.findOne({
          projectId: project._id,
          userId: memberId,
        }).lean();

        if (!existingMember) {
          await ProjectMember.create({
            projectId: project._id,
            userId: memberId,
            role: "project-member",
            createdBy: userId,
          });
        }
      }
    }

    // Notify workspace members about new project
    try {
      const { createNotification } = require("./notificationController");
      const { User } = require("../models");

      // Get all workspace members except creator
      const workspaceMembers = await WorkspaceMember.find({
        workspaceId: workspaceId,
      }).lean();

      const creator = await User.findById(userId).lean();
      const creatorName =
        creator && creator.firstName && creator.lastName
          ? `${creator.firstName} ${creator.lastName}`
          : creator?.userName || "Someone";

      const mongoose = require("mongoose");
      const creatorIdObj =
        typeof userId === "string"
          ? new mongoose.Types.ObjectId(userId)
          : userId;

      // Notify each workspace member
      for (const member of workspaceMembers) {
        if (member.userId.toString() !== userId.toString()) {
          await createNotification({
            message: `${creatorName} created a new project: "${name}"`,
            type: "GENERAL",
            recipientId: member.userId,
            actorId: creatorIdObj,
            entityType: "PROJECT",
            entityId: project._id,
            createdBy: creatorIdObj,
          });
        }
      }
    } catch (error) {
      console.warn("Failed to create project notification:", error);
    }

    // Populate and transform project
    const populatedProject = await Project.findById(project._id)
      .populate("statusId")
      .populate("workSpaceId")
      .populate("createdBy", "userName email firstName lastName")
      .lean();

    const transformedProject = transformProject(populatedProject);

    res.status(201).json({
      success: true,
      data: transformedProject,
    });
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create project",
      details: error.message,
    });
  }
};

// Update project
exports.updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, statusId, status } = req.body;
    const currentUserId = req.user.id || req.user._id;

    const existingProject = await Project.findById(id).lean();
    if (!existingProject) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    const creatorId =
      typeof existingProject.createdBy === "object"
        ? existingProject.createdBy?._id?.toString() ||
          existingProject.createdBy?.id?.toString()
        : existingProject.createdBy?.toString();
    const isCreator = creatorId === currentUserId?.toString();
    const membership = await ProjectMember.findOne({
      projectId: id,
      userId: currentUserId,
    }).lean();
    const isProjectManager = membership?.role === "project-manager";
    if (!isCreator && !isProjectManager) {
      return res.status(403).json({
        success: false,
        error: "Only project creator or manager can update project",
      });
    }

    let actualStatusId = statusId;
    if (
      !actualStatusId &&
      typeof status === "string" &&
      status.trim().length > 0
    ) {
      const { Status } = require("../models");
      const normalized = status.trim().toLowerCase().replace(/\s+/g, "-");
      const candidateNames = {
        active: ["Active", "In Progress", "Open"],
        archived: ["Archived", "Done", "Closed"],
      }[normalized] || [status.trim()];

      const foundStatus = await Status.findOne({
        groupStatusId: existingProject.projectGroupStatusId,
        name: { $in: candidateNames },
      })
        .sort({ index: 1 })
        .lean();
      if (foundStatus) {
        actualStatusId = foundStatus._id;
      }
    }

    const updateData = {
      modifiedBy: req.user._id,
    };
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (actualStatusId !== undefined) updateData.statusId = actualStatusId;

    const project = await Project.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Populate and transform project
    const populatedProject = await Project.findById(id)
      .populate("statusId")
      .populate("workSpaceId")
      .populate("createdBy", "userName email firstName lastName")
      .lean();

    const transformedProject = transformProject(populatedProject);

    res.json({
      success: true,
      data: transformedProject,
    });
  } catch (error) {
    console.error("Error updating project:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update project",
    });
  }
};

// Delete project
exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id || req.user._id;

    const projectToDelete = await Project.findById(id).lean();
    if (!projectToDelete) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }
    const creatorId =
      typeof projectToDelete.createdBy === "object"
        ? projectToDelete.createdBy?._id?.toString() ||
          projectToDelete.createdBy?.id?.toString()
        : projectToDelete.createdBy?.toString();
    const isCreator = creatorId === currentUserId?.toString();
    const membership = await ProjectMember.findOne({
      projectId: id,
      userId: currentUserId,
    }).lean();
    const isProjectManager = membership?.role === "project-manager";
    if (!isCreator && !isProjectManager) {
      return res.status(403).json({
        success: false,
        error: "Only project creator or manager can delete project",
      });
    }

    const project = await Project.findByIdAndDelete(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Also delete project members
    await ProjectMember.deleteMany({ projectId: id });

    res.json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete project",
    });
  }
};

// Get sub-projects
exports.getSubProjects = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId format (24 hex characters)
    if (!id || typeof id !== "string" || !/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        error:
          "Invalid project ID format. Expected MongoDB ObjectId (24 hex characters).",
      });
    }

    const subProjects = await Project.find({ parentId: id })
      .populate("statusId")
      .populate("createdBy", "userName email firstName lastName")
      .sort({ createdTime: -1 })
      .lean();

    // Get members and tasks count for each sub-project
    const { Task } = require("../models");
    const transformedSubProjects = await Promise.all(
      subProjects.map(async (subProject) => {
        const transformed = transformProject(subProject);
        if (!transformed) return null;

        // Get members
        const members = await ProjectMember.find({ projectId: subProject._id })
          .populate("userId", "userName email firstName lastName avatarUrl")
          .lean();
        transformed.members = members
          .map(transformProjectMember)
          .filter(Boolean);

        // Get tasks count
        const tasksCount = await Task.countDocuments({
          projectId: subProject._id,
        });
        transformed.tasksCount = tasksCount;
        // Also set tasks array for compatibility
        transformed.tasks = Array(tasksCount).fill(null);

        return transformed;
      }),
    );

    res.json({
      success: true,
      data: transformedSubProjects.filter(Boolean),
    });
  } catch (error) {
    console.error("Error fetching sub-projects:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch sub-projects",
      details: error.message,
    });
  }
};

// Create sub-project
exports.createSubProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: "Name is required",
      });
    }

    // Get parent project to inherit workspace
    const parentProject = await Project.findById(id);
    if (!parentProject) {
      return res.status(404).json({
        success: false,
        error: "Parent project not found",
      });
    }

    const subProject = await Project.create({
      name,
      description,
      parentId: id,
      workSpaceId: parentProject.workSpaceId,
      taskGroupStatusId: parentProject.taskGroupStatusId,
      projectGroupStatusId: parentProject.projectGroupStatusId,
      groupImportanceId: parentProject.groupImportanceId,
      createdBy: req.user._id,
    });

    // Add creator as project manager
    await ProjectMember.create({
      projectId: subProject._id,
      userId: req.user.id || req.user._id,
      role: "project-manager", // Creator is the project manager
      createdBy: req.user.id || req.user._id,
    });

    // Notify parent project members about new sub-project
    try {
      const { createNotification } = require("./notificationController");
      const { ProjectMember, User } = require("../models");

      // Get all parent project members except creator
      const parentMembers = await ProjectMember.find({
        projectId: id,
      }).lean();

      const creator = await User.findById(req.user._id).lean();
      const creatorName =
        creator && creator.firstName && creator.lastName
          ? `${creator.firstName} ${creator.lastName}`
          : creator?.userName || "Someone";

      const mongoose = require("mongoose");
      const creatorIdObj =
        typeof req.user._id === "string"
          ? new mongoose.Types.ObjectId(req.user._id)
          : req.user._id;

      // Notify each parent project member
      for (const member of parentMembers) {
        if (member.userId.toString() !== req.user._id.toString()) {
          await createNotification({
            message: `${creatorName} created a sub-project: "${name}" under "${parentProject.name}"`,
            type: "GENERAL",
            recipientId: member.userId,
            actorId: creatorIdObj,
            entityType: "PROJECT",
            entityId: subProject._id,
            createdBy: creatorIdObj,
          });
        }
      }
    } catch (error) {
      console.warn("Failed to create sub-project notification:", error);
      // Don't fail the request if notification creation fails
    }

    // Populate and transform sub-project
    const populatedSubProject = await Project.findById(subProject._id)
      .populate("statusId")
      .populate("createdBy", "userName email firstName lastName")
      .lean();

    const transformedSubProject = transformProject(populatedSubProject);

    res.status(201).json({
      success: true,
      data: transformedSubProject,
    });
  } catch (error) {
    console.error("Error creating sub-project:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create sub-project",
    });
  }
};

// Add member to project
exports.addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, roleId } = req.body;
    const currentUserId = req.user.id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: "userId is required",
      });
    }

    // Check if current user is project creator (owner)
    const project = await Project.findById(id).lean();
    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Get creator ID - project.createdBy can be ObjectId or populated object
    let creatorId;
    if (project.createdBy) {
      if (typeof project.createdBy === "object") {
        creatorId =
          project.createdBy._id?.toString() || project.createdBy.id?.toString();
      } else {
        creatorId = project.createdBy.toString();
      }
    }

    let isCreator = creatorId === currentUserId?.toString();

    // Fallback: If createdBy is not set, check if user is project-manager
    if (!creatorId) {
      const currentUserMember = await ProjectMember.findOne({
        projectId: id,
        userId: currentUserId,
      }).lean();
      isCreator = currentUserMember?.role === "project-manager";
    }

    if (!isCreator) {
      return res.status(403).json({
        success: false,
        error: "Only project creator or manager can invite members",
      });
    }

    // Check if member already exists
    const existingMember = await ProjectMember.findOne({
      projectId: id,
      userId,
    });

    if (existingMember) {
      return res.status(400).json({
        success: false,
        error: "User is already a member of this project",
      });
    }

    // 🔐 SECURITY: Check if userId is a WorkspaceMember of this workspace
    const { WorkspaceMember } = require("../models");
    const isMemberOfWorkspace = await WorkspaceMember.findOne({
      workspaceId: project.workSpaceId,
      userId: userId,
    }).lean();

    if (!isMemberOfWorkspace) {
      return res.status(403).json({
        success: false,
        error: "User must be a member of the workspace to join this project",
      });
    }

    // Map role string to role field
    let role = "project-member";
    if (roleId) {
      // If roleId is a string like "project-manager", use it directly
      if (typeof roleId === "string" && roleId.startsWith("project-")) {
        role = roleId;
      } else {
        // If roleId is not a recognized role string, fallback safely.
        role = "project-member"; // Default
      }
    }

    const member = await ProjectMember.create({
      projectId: id,
      userId,
      role: role, // Use role string instead of roleId
      createdBy: req.user._id,
    });

    // Create notification for new member
    try {
      const { createNotification } = require("./notificationController");
      const { User, Project } = require("../models");
      const inviter = await User.findById(req.user.id || req.user._id).lean();
      const project = await Project.findById(id).lean();

      if (
        inviter &&
        project &&
        userId.toString() !== (req.user.id || req.user._id).toString()
      ) {
        const inviterName =
          inviter.firstName && inviter.lastName
            ? `${inviter.firstName} ${inviter.lastName}`
            : inviter.userName;

        const mongoose = require("mongoose");
        const userIdObjectId =
          typeof userId === "string"
            ? new mongoose.Types.ObjectId(userId)
            : userId;
        const inviterIdObjectId =
          typeof (req.user.id || req.user._id) === "string"
            ? new mongoose.Types.ObjectId(req.user.id || req.user._id)
            : req.user.id || req.user._id;

        await createNotification({
          message: `${inviterName} added you to project: "${project.name}"`,
          type: "GENERAL",
          recipientId: userIdObjectId,
          actorId: inviterIdObjectId,
          entityType: "PROJECT",
          entityId: id,
          createdBy: inviterIdObjectId,
        });
      }
    } catch (error) {
      console.warn("Failed to create project member notification:", error);
      // Don't fail the request if notification creation fails
    }

    res.status(201).json({
      success: true,
      data: member,
    });
  } catch (error) {
    console.error("Error adding member:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add member",
    });
  }
};

// Remove member from project
exports.removeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;
    const currentUserId = req.user.id;

    // Check if project exists
    const project = await Project.findById(id).lean();
    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Get creator ID - project.createdBy can be ObjectId or populated object
    let creatorId;
    if (project.createdBy) {
      if (typeof project.createdBy === "object") {
        creatorId =
          project.createdBy._id?.toString() || project.createdBy.id?.toString();
      } else {
        creatorId = project.createdBy.toString();
      }
    }

    const isCreator = creatorId === currentUserId?.toString();
    const isRemovingSelf = userId === currentUserId?.toString();

    // Check if current user is project manager
    const currentUserMember = await ProjectMember.findOne({
      projectId: id,
      userId: currentUserId,
    }).lean();
    const isProjectManager = currentUserMember?.role === "project-manager";

    // CREATOR or PROJECT-MANAGER can remove others, MEMBER can only remove self (leave)
    if (!isRemovingSelf && !isCreator && !isProjectManager) {
      return res.status(403).json({
        success: false,
        error: "Only project creator or manager can remove other members",
      });
    }

    // If creator is trying to remove self, they must transfer ownership first
    if (isRemovingSelf && isCreator) {
      return res.status(403).json({
        success: false,
        error: "Project creator must transfer ownership before leaving",
      });
    }

    const member = await ProjectMember.findOneAndDelete({
      projectId: id,
      userId,
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        error: "Member not found",
      });
    }

    res.json({
      success: true,
      message: "Member removed successfully",
    });
  } catch (error) {
    console.error("Error removing member:", error);
    res.status(500).json({
      success: false,
      error: "Failed to remove member",
    });
  }
};

// Add comment to project
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id || req.user._id;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Comment content is required",
      });
    }

    const { Comment } = require("../models");
    // Convert userId to ObjectId if it's a string
    const mongoose = require("mongoose");
    const userIdObjectId =
      typeof userId === "string" ? new mongoose.Types.ObjectId(userId) : userId;
    const entityIdObjectId =
      typeof id === "string" ? new mongoose.Types.ObjectId(id) : id;

    const comment = await Comment.create({
      content: content.trim(),
      userId: userIdObjectId,
      entityType: "PROJECT",
      entityId: entityIdObjectId,
      createdBy: userIdObjectId,
    });

    const populatedComment = await Comment.findById(comment._id)
      .populate("userId", "userName email firstName lastName avatarUrl")
      .lean();

    // Get project to notify members
    const project = await Project.findById(id).lean();

    // Notify project members about new comment (except the commenter)
    if (project) {
      try {
        const { createNotification } = require("./notificationController");
        const { ProjectMember, User } = require("../models");
        const members = await ProjectMember.find({ projectId: id }).lean();
        const commenter = await User.findById(userId).lean();

        if (commenter) {
          const commenterName =
            commenter.firstName && commenter.lastName
              ? `${commenter.firstName} ${commenter.lastName}`
              : commenter.userName;

          const mongoose = require("mongoose");
          const userIdObjectId =
            typeof userId === "string"
              ? new mongoose.Types.ObjectId(userId)
              : userId;

          // Notify all project members except the commenter
          for (const member of members) {
            if (member.userId.toString() !== userId.toString()) {
              await createNotification({
                message: `${commenterName} commented on project: "${project.name}"`,
                type: "GENERAL",
                recipientId: member.userId,
                actorId: userIdObjectId,
                entityType: "PROJECT",
                entityId: id,
                createdBy: userIdObjectId,
              });
            }
          }
        }
      } catch (error) {
        console.warn("Failed to create project comment notification:", error);
        // Don't fail the request if notification creation fails
      }
    }

    const { transformUser } = require("../utils/transformData");
    res.status(201).json({
      success: true,
      data: {
        id: populatedComment._id.toString(),
        userId:
          populatedComment.userId._id?.toString() || populatedComment.userId.id,
        user: transformUser(populatedComment.userId),
        content: populatedComment.content,
        createdAt: populatedComment.createdTime,
      },
    });
  } catch (error) {
    console.error("Add comment error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add comment",
    });
  }
};

// Get project tags
exports.getTags = async (req, res) => {
  try {
    const { id } = req.params;
    const { ProjectTag, Tag } = require("../models");

    const projectTags = await ProjectTag.find({ projectId: id })
      .populate("tagId")
      .sort({ index: 1 })
      .lean();

    const tags = projectTags.map((pt) => ({
      id: pt.tagId._id.toString(),
      name: pt.tagId.name,
      color: pt.tagId.color || "",
      backgroundColor: pt.tagId.backgroundColor || "",
      projectTagId: pt._id.toString(),
    }));

    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    console.error("Error fetching project tags:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch project tags",
    });
  }
};

// Add tag to project
exports.addTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color, backgroundColor } = req.body;
    const userId = req.user.id || req.user._id;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: "Tag name is required",
      });
    }

    const { ProjectTag, Tag, Project } = require("../models");
    const mongoose = require("mongoose");

    // Check if project exists
    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Find or create tag
    let tag = await Tag.findOne({ name: name.trim() });
    if (!tag) {
      tag = await Tag.create({
        name: name.trim(),
        color: color || "",
        backgroundColor: backgroundColor || "",
        createdBy: userId,
      });
    }

    // Check if tag is already added to project
    const existingProjectTag = await ProjectTag.findOne({
      projectId: id,
      tagId: tag._id,
    });

    if (existingProjectTag) {
      return res.status(400).json({
        success: false,
        error: "Tag is already added to this project",
      });
    }

    // Get max index for this project
    const maxIndexProjectTag = await ProjectTag.findOne({ projectId: id })
      .sort({ index: -1 })
      .lean();
    const nextIndex = maxIndexProjectTag
      ? (maxIndexProjectTag.index || 0) + 1
      : 0;

    // Add tag to project
    const projectTag = await ProjectTag.create({
      projectId: id,
      tagId: tag._id,
      index: nextIndex,
      createdBy: userId,
    });

    const populatedProjectTag = await ProjectTag.findById(projectTag._id)
      .populate("tagId")
      .lean();

    res.status(201).json({
      success: true,
      data: {
        id: populatedProjectTag.tagId._id.toString(),
        name: populatedProjectTag.tagId.name,
        color: populatedProjectTag.tagId.color || "",
        backgroundColor: populatedProjectTag.tagId.backgroundColor || "",
        projectTagId: populatedProjectTag._id.toString(),
      },
    });
  } catch (error) {
    console.error("Error adding tag:", error);
    res.status(500).json({
      success: false,
      error: "Failed to add tag",
    });
  }
};

// Remove tag from project
exports.removeTag = async (req, res) => {
  try {
    const { id, tagId } = req.params;
    const { ProjectTag, Tag } = require("../models");

    // Find project tag by projectId and tagId
    const projectTag = await ProjectTag.findOneAndDelete({
      projectId: id,
      tagId: tagId,
    });

    if (!projectTag) {
      return res.status(404).json({
        success: false,
        error: "Tag not found in this project",
      });
    }

    res.json({
      success: true,
      message: "Tag removed successfully",
    });
  } catch (error) {
    console.error("Error removing tag:", error);
    res.status(500).json({
      success: false,
      error: "Failed to remove tag",
    });
  }
};

// Get project status groups and importance groups
exports.getStatusAndImportanceGroups = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      Project,
      GroupStatus,
      Status,
      GroupImportance,
      Importance,
    } = require("../models");

    const project = await Project.findById(id)
      .populate("taskGroupStatusId")
      .populate("projectGroupStatusId")
      .populate("groupImportanceId")
      .lean();

    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found",
      });
    }

    // Get task statuses
    const taskStatuses = await Status.find({
      groupStatusId: project.taskGroupStatusId,
    })
      .sort({ index: 1 })
      .lean();

    // Get project statuses
    const projectStatuses = await Status.find({
      groupStatusId: project.projectGroupStatusId,
    })
      .sort({ index: 1 })
      .lean();

    // Get importance levels
    const importanceLevels = await Importance.find({
      groupImportanceId: project.groupImportanceId,
    })
      .sort({ index: 1 })
      .lean();

    res.json({
      success: true,
      data: {
        taskGroupStatus: {
          id: project.taskGroupStatusId._id.toString(),
          name: project.taskGroupStatusId.name,
          color: project.taskGroupStatusId.color || "",
          backgroundColor: project.taskGroupStatusId.backgroundColor || "",
        },
        projectGroupStatus: {
          id: project.projectGroupStatusId._id.toString(),
          name: project.projectGroupStatusId.name,
          color: project.projectGroupStatusId.color || "",
          backgroundColor: project.projectGroupStatusId.backgroundColor || "",
        },
        groupImportance: {
          id: project.groupImportanceId._id.toString(),
          name: project.groupImportanceId.name,
        },
        taskStatuses: taskStatuses.map((s) => ({
          id: s._id.toString(),
          name: s.name,
          color: s.color || "",
          backgroundColor: s.backgroundColor || "",
          index: s.index || 0,
        })),
        projectStatuses: projectStatuses.map((s) => ({
          id: s._id.toString(),
          name: s.name,
          color: s.color || "",
          backgroundColor: s.backgroundColor || "",
          index: s.index || 0,
        })),
        importanceLevels: importanceLevels.map((i) => ({
          id: i._id.toString(),
          name: i.name,
          color: i.color || "",
          backgroundColor: i.backgroundColor || "",
          index: i.index || 0,
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching status and importance groups:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch status and importance groups",
    });
  }
};
