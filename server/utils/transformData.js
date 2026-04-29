"use strict";

/**
 * Transform MongoDB document to frontend format
 * Converts _id to id and handles field mappings
 */

/**
 * Transform a single document
 */
function transformDocument(doc) {
  if (!doc) return null;
  
  const transformed = { ...doc };
  
  // Convert _id to id
  if (doc._id) {
    transformed.id = doc._id.toString();
    delete transformed._id;
  }
  
  // Convert createdTime to createdAt
  if (doc.createdTime) {
    transformed.createdAt = doc.createdTime;
    delete transformed.createdTime;
  }
  
  // Convert modifiedTime to updatedAt (if needed)
  if (doc.modifiedTime) {
    transformed.updatedAt = doc.modifiedTime;
    delete transformed.modifiedTime;
  }
  
  return transformed;
}

/**
 * Transform array of documents
 */
function transformDocuments(docs) {
  if (!Array.isArray(docs)) return [];
  return docs.map(transformDocument).filter(Boolean);
}

/**
 * Transform Task from backend to frontend format
 */
function transformTask(task) {
  if (!task) return null;
  
  const transformed = transformDocument(task);
  
  // name → title
  if (task.name) {
    transformed.title = task.name;
    delete transformed.name;
  }
  
  // statusId (object) → status (string)
  if (task.statusId) {
    if (typeof task.statusId === 'object' && task.statusId.name) {
      // Map status name to frontend format
      const statusName = task.statusId.name.toLowerCase().replace(/\s+/g, '-');
      // Map common status names to frontend format
      const statusMap = {
        'todo': 'todo',
        'to-do': 'todo',
        'in-progress': 'in-progress',
        'inprogress': 'in-progress',
        'in-review': 'in-review',
        'inreview': 'in-review',
        'review': 'in-review',
        'done': 'done',
        'completed': 'done',
      };
      transformed.status = statusMap[statusName] || statusName;
    } else if (typeof task.statusId === 'string') {
      transformed.status = task.statusId;
    } else {
      // Default status if statusId is null/undefined
      transformed.status = 'todo';
    }
    delete transformed.statusId;
  } else {
    // Default status if no statusId
    transformed.status = 'todo';
  }
  
  // priority: "Low", "Medium", "High", "Highest" → "low", "medium", "high", "urgent"
  if (task.priority) {
    const priorityMap = {
      'Low': 'low',
      'Medium': 'medium',
      'High': 'high',
      'Highest': 'urgent'
    };
    transformed.priority = priorityMap[task.priority] || task.priority.toLowerCase();
  }
  
  // assigneeId → assignee
  if (task.assigneeId) {
    transformed.assignee = transformUser(task.assigneeId);
    delete transformed.assigneeId;
  }

  // projectId may be populated (object) or stored as ObjectId (string)
  // Frontend expects `projectId` to be a string id.
  if (task.projectId) {
    if (typeof task.projectId === "object") {
      transformed.projectId =
        task.projectId._id?.toString() || task.projectId.id || task.projectId.toString();
    } else {
      transformed.projectId = task.projectId;
    }
  }
  
  // endDate → dueDate
  // Always include dueDate field, even if null/undefined
  if (task.endDate) {
    transformed.dueDate = task.endDate;
  } else {
    transformed.dueDate = null; // Explicitly set to null if no endDate
  }
  delete transformed.endDate; // Remove endDate field
  
  // Transform nested arrays
  if (task.comments) {
    transformed.comments = transformComments(task.comments);
  }
  
  if (task.tags) {
    transformed.tags = task.tags.map(tag => typeof tag === 'object' ? tag.name : tag);
  }
  
  if (task.coordinators) {
    transformed.coordinators = task.coordinators.map(transformUser);
  }
  
  if (task.subtasks) {
    transformed.subtasks = task.subtasks.map(transformTask);
  }
  
  return transformed;
}

/**
 * Transform Project from backend to frontend format
 */
function transformProject(project) {
  if (!project) return null;
  
  const transformed = transformDocument(project);
  
  // workSpaceId → workspaceId
  if (project.workSpaceId) {
    if (typeof project.workSpaceId === 'object') {
      transformed.workspaceId = project.workSpaceId._id?.toString() || project.workSpaceId.id;
    } else {
      transformed.workspaceId = project.workSpaceId.toString();
    }
    delete transformed.workSpaceId;
  }
  
  // statusId → status
  if (project.statusId) {
    if (typeof project.statusId === 'object' && project.statusId.name) {
      const statusName = project.statusId.name.toLowerCase();
      transformed.status = statusName === 'active' || statusName === 'archived' ? statusName : 'active';
    } else {
      transformed.status = 'active'; // default
    }
    delete transformed.statusId;
  } else {
    transformed.status = 'active'; // default if no statusId
  }
  
  // Transform members
  if (project.members) {
    transformed.members = project.members.map(transformProjectMember);
  }
  
  // Transform tasks if present
  if (project.tasks) {
    transformed.tasks = project.tasks.map(transformTask);
  }
  
  return transformed;
}

/**
 * Transform Workspace from backend to frontend format
 */
function transformWorkspace(workspace) {
  if (!workspace) return null;
  
  const transformed = transformDocument(workspace);
  
  // Transform owner (createdBy)
  if (workspace.createdBy) {
    transformed.owner = transformUser(workspace.createdBy);
    delete transformed.createdBy;
  }
  
  // Transform members
  if (workspace.members) {
    transformed.members = workspace.members.map(transformWorkspaceMember);
  }
  
  // Transform projects
  if (workspace.projects) {
    transformed.projects = workspace.projects.map(transformProject);
  }
  
  return transformed;
}

/**
 * Transform User
 */
function transformUser(user) {
  if (!user) return null;
  
  const transformed = transformDocument(user);
  
  // Ensure id field
  if (user._id && !transformed.id) {
    transformed.id = user._id.toString();
  }

  // FE frequently renders user.name directly.
  if (!transformed.name) {
    const fullName = `${transformed.firstName || ""} ${transformed.lastName || ""}`.trim();
    transformed.name = fullName || transformed.userName || transformed.email || "Unknown User";
  }
  
  return transformed;
}

/**
 * Transform WorkspaceMember
 */
function transformWorkspaceMember(member) {
  if (!member) return null;
  
  // Extract user info if populated
  let user = null;
  if (member.userId && typeof member.userId === 'object') {
    user = transformUser(member.userId);
  }
  
  const transformed = {
    userId: typeof member.userId === 'object' 
      ? (member.userId._id?.toString() || member.userId.id)
      : member.userId.toString(),
    user: user, // Include full user object if available
    workspaceRole: member.role || member.workspaceRole || 'workspace-member',
    joinedAt: member.createdTime || member.joinedAt || new Date().toISOString(),
  };
  
  return transformed;
}

/**
 * Transform ProjectMember
 */
function transformProjectMember(member) {
  if (!member) return null;
  
  // Extract user info if populated
  let user = null;
  if (member.userId && typeof member.userId === 'object') {
    user = transformUser(member.userId);
  }
  
  const transformed = {
    userId: typeof member.userId === 'object'
      ? (member.userId._id?.toString() || member.userId.id)
      : member.userId.toString(),
    user: user, // Include full user object if available
    projectRole: member.role || member.projectRole || 'project-member',
    joinedAt: member.createdTime || member.joinedAt || new Date().toISOString(),
  };
  
  return transformed;
}

/**
 * Transform Comment
 */
function transformComment(comment) {
  if (!comment) return null;
  
  const transformed = transformDocument(comment);
  
  // Keep userId and provide both user + author for compatibility across pages.
  if (comment.userId) {
    if (typeof comment.userId === "object") {
      const transformedUser = transformUser(comment.userId);
      transformed.userId = transformedUser?.id || null;
      transformed.user = transformedUser;
      transformed.author = transformedUser;
    } else {
      transformed.userId = comment.userId.toString();
    }
  }
  
  // entityId → taskId or projectId
  if (comment.entityType === 'TASK' && comment.entityId) {
    transformed.taskId = comment.entityId.toString();
    delete transformed.entityId;
  }
  
  return transformed;
}

function transformComments(comments) {
  if (!Array.isArray(comments)) return [];
  return comments.map(transformComment).filter(Boolean);
}

/**
 * Transform array of tasks
 */
function transformTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks.map(transformTask).filter(Boolean);
}

module.exports = {
  transformDocument,
  transformDocuments,
  transformTask,
  transformTasks,
  transformProject,
  transformWorkspace,
  transformUser,
  transformWorkspaceMember,
  transformProjectMember,
  transformComment,
  transformComments,
};

