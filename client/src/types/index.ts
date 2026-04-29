export type UserRole =
  | "admin"
  | "workspace-owner"
  | "workspace-manager"
  | "workspace-member"
  | "project-manager"
  | "project-member";

export interface User {
  id: string; // Backend: _id → transformed to id
  name?: string; // Derived display name for UI convenience
  email: string; // Backend: email
  userName: string; // Backend: userName
  firstName?: string; // Backend: firstName (default: "")
  lastName?: string; // Backend: lastName (default: "")
  avatarUrl?: string | null; // Backend: avatarUrl (default: null)
  bio?: string;
  jobTitle?: string;
  department?: string;
  role?: UserRole; // Not in backend model, derived from membership
  createdAt?: string; // Backend: createdTime
  updatedAt?: string; // Backend: modifiedTime
}

export interface WorkspaceMember {
  userId: string;
  user?: User; // Full user object if available
  workspaceRole: "workspace-owner" | "workspace-manager" | "workspace-member";
  joinedAt: string;
}

export interface ProjectMember {
  userId: string;
  user?: User; // Full user object if available
  projectRole: "project-manager" | "project-member" | "viewer";
  joinedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  owner: User;
  members: WorkspaceMember[];
  projects: Project[];
  createdAt: string;
  userRole?: UserRole; // User's role in this workspace (from backend)
}

export interface Project {
  id: string;
  workspaceId: string; // Backend: workSpaceId → transformed
  name: string;
  description?: string;
  createdBy?: string | User | { id?: string; _id?: string };
  status: "active" | "archived"; // Backend: statusId (ObjectId) → transformed to string
  parentId?: string | null; // Backend: parentId (ObjectId) for sub-projects
  taskGroupStatusId?: string; // Backend: taskGroupStatusId (ObjectId)
  projectGroupStatusId?: string; // Backend: projectGroupStatusId (ObjectId)
  groupImportanceId?: string; // Backend: groupImportanceId (ObjectId)
  members?: ProjectMember[]; // Backend: members via ProjectMember model
  tasks?: Task[]; // Backend: tasks via Task model
  comments?: Comment[]; // Backend: comments via Comment model
  attachments?: Attachment[]; // Backend: attachments via Attachment model
  createdAt: string; // Backend: createdTime
  updatedAt?: string; // Backend: modifiedTime
  userRole?: UserRole; // User's role in this project (from backend)
}

export interface Task {
  id: string;
  projectId: string;
  title: string; // Backend: name
  description?: string;
  status: "todo" | "in-progress" | "in-review" | "done"; // Backend: statusId (ObjectId) → transformed to string
  priority: "low" | "medium" | "high" | "urgent"; // Backend: "Low" | "Medium" | "High" | "Highest" → transformed
  assignee?: User; // Backend: assigneeId (ObjectId) → transformed to User object
  dueDate?: string | null; // Backend: endDate → transformed to dueDate
  startDate?: string | null; // Backend: startDate
  progress?: number; // Backend: progress (0-100)
  importanceId?: string; // Backend: importanceId (ObjectId)
  parentId?: string | null; // Backend: parentId (ObjectId) for subtasks
  tags?: string[]; // Backend: tags via TaskTag
  coordinators?: User[]; // Backend: coordinators via TaskCoordinator
  subtasks?: Task[]; // Backend: tasks with parentId
  comments?: Comment[]; // Backend: comments via Comment model
  attachments?: Attachment[]; // Backend: attachments via Attachment model
  createdAt: string; // Backend: createdTime
  updatedAt?: string; // Backend: modifiedTime
}

export interface Comment {
  id: string;
  userId: string; // Backend: userId (ObjectId)
  user?: User; // Backend: userId populated → transformed to User object
  entityType?: "TASK" | "PROJECT"; // Backend: entityType
  entityId?: string; // Backend: entityId (ObjectId)
  // For backward compatibility
  taskId?: string; // Derived from entityId if entityType is "TASK"
  author?: User; // Alias for user
  content: string; // Backend: content
  createdAt: string; // Backend: createdTime
}

export interface AuthState {
  user: User | null;
  token?: string;
  isAuthenticated: boolean;
}

export interface Attachment {
  id: string;
  name: string; // Backend: fileName
  type: string; // Backend: fileType
  size?: number; // Not stored in backend model
  url: string; // Backend: fileUrl
  uploadedBy: string; // Backend: uploaderId (ObjectId)
  user?: User; // Backend: uploaderId populated → transformed to User object
  entityType?: "TASK" | "PROJECT"; // Backend: entityType
  entityId?: string; // Backend: entityId (ObjectId)
  uploadedAt: string; // Backend: uploadTime
}

export interface Notification {
  id: string;
  message: string; // Backend: message
  type: "ASSIGN_TASK" | "MENTION_COMMENT" | "STATUS_CHANGE" | "GENERAL"; // Backend: type enum
  recipientId: string; // Backend: recipientId (ObjectId)
  actorId: string; // Backend: actorId (ObjectId)
  actor?: User; // Backend: actorId populated → transformed to User object
  entityType: "TASK" | "PROJECT"; // Backend: entityType
  entityId: string; // Backend: entityId (ObjectId)
  isRead: boolean; // Backend: isRead
  createdAt: string; // Backend: createdTime
}

export interface ActivityLog {
  id: string;
  type:
    | "task-created"
    | "task-completed"
    | "task-updated"
    | "comment"
    | "member-added";
  user: string;
  action: string;
  target: string;
  timestamp: Date;
}

export interface Status {
  id: string;
  name: string; // Backend: name
  color?: string; // Backend: color
  backgroundColor?: string; // Backend: backgroundColor
  groupStatusId: string; // Backend: groupStatusId (ObjectId)
  index?: number; // Backend: index
  createdAt?: string; // Backend: createdTime
}

export interface Importance {
  id: string;
  name: string; // Backend: name
  color?: string; // Backend: color
  backgroundColor?: string; // Backend: backgroundColor
  description?: string; // Backend: description
  groupImportanceId: string; // Backend: groupImportanceId (ObjectId)
  createdAt?: string; // Backend: createdTime
}

export interface Tag {
  id: string;
  name: string; // Backend: name
  color?: string; // Backend: color
  backgroundColor?: string; // Backend: backgroundColor
  createdAt?: string; // Backend: createdTime
}
