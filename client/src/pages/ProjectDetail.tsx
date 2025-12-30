"use client";

import React from "react";
import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { TaskCard } from "../components/Dashboard/TaskCard";
import { TaskListView } from "../components/Dashboard/TaskListView";
import { KanbanBoard } from "../components/Dashboard/KanbanBoard";
import { CalendarView } from "../components/Dashboard/CalendarView";
import { CreateSubProjectModal } from "../components/Project/CreateSubProjectModal";
import { InviteMemberModal } from "../components/Project/InviteMemberModal";
import { ProjectSettings } from "../components/Project/ProjectSettings";
import { CreateTaskModal } from "../components/Task/CreateTaskModal";
import {
  Plus,
  ArrowLeft,
  Settings,
  Trash2,
  Users,
  LayoutGrid,
  ListIcon,
  CalendarIcon,
  MessageSquare,
  Paperclip,
  Tag as TagIcon,
  FolderTree,
  Eye,
  Download,
  X,
} from "lucide-react";
import type { Project, Task, ProjectMember, User } from "../types";
import { Protected } from "../components/Auth/Protected";
import { usePermissions } from "../hooks/usePermissions";
import { useAuth } from "../hooks/useAuth";
import { RoleBadge } from "../components/ui/RoleBadge";
import { Breadcrumb } from "../components/ui/Breadcrumb";
import { useToast } from "../hooks/useToast";
import { ToastContainer } from "../components/Notifications/ToastContainer";
import { Button } from "../components/ui/button";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";
import { useTasks } from "../hooks/useTasks";
import {
  useProject,
  useSubProjects,
  useWorkspace,
} from "../hooks/useWorkspaces";
import { projectAPI } from "../api/workspaces";
import { taskAPI } from "../api/tasks";

type ViewType = "list" | "board" | "calendar";
type TabType =
  | "tasks"
  | "subprojects"
  | "members"
  | "settings"
  | "comments"
  | "files";

interface Comment {
  id: string;
  userId: string;
  user?: User;
  content: string;
  createdAt: string;
}

interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedBy: string;
  user?: User;
  uploadedAt: string;
  url?: string;
  downloadUrl?: string; // URL for downloading original file without transformation
}

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const {
    canEditProject,
    canDeleteProject,
    canCreateTask,
    canInviteMembers,
    canRemoveMembers,
  } = usePermissions();
  const { user } = useAuth();

  // Use real API hooks
  const {
    project,
    loading: projectLoading,
    refetch: refetchProject,
  } = useProject(projectId);
  const { workspace } = useWorkspace(project?.workspaceId || "");
  const { project: parentProject } = useProject(project?.parentId || undefined);

  // Store current user ID to prevent changes during render
  const currentUserId = user?.id;

  // Check if current user is project creator or has manager role in this project
  const isProjectCreator =
    project &&
    currentUserId &&
    (project.createdBy === currentUserId ||
      (typeof project.createdBy === "object" &&
        project.createdBy?.id === currentUserId) ||
      (typeof project.createdBy === "object" &&
        project.createdBy?._id === currentUserId));
  const currentUserMember = project?.members?.find(
    (m) => m.userId === currentUserId || m.user?.id === currentUserId
  );
  const isProjectManager = currentUserMember?.projectRole === "project-manager";

  console.log('🔍 Project permissions:', {
    projectCreatedBy: project?.createdBy,
    userId: currentUserId,
    isProjectCreator,
    currentUserRole: currentUserMember?.projectRole,
    isProjectManager,
  });

  // Permissions based on OWNER vs MEMBER
  // OWNER: can view, invite, remove others
  // MEMBER: can view, leave project (remove self)
  const canViewMembers = true; // Everyone can view members
  // Creator or project-manager can invite members (for both regular projects and sub-projects)
  const canInviteNewMembers = isProjectCreator || isProjectManager;
  // Creator or project-manager can remove others
  // If createdBy doesn't exist, allow project-manager to manage members
  const canRemoveOtherMembers = isProjectCreator || isProjectManager;
  const canLeaveProject =
    !!currentUserMember && !isProjectCreator && !isProjectManager; // MEMBER can leave, but OWNER/MANAGER must transfer ownership first

  // Legacy permissions (kept for backward compatibility)
  const canManageMembers =
    canInviteMembers() || isProjectCreator || isProjectManager;
  // Allow any project member to upload and delete files
  const canUploadFile =
    !!currentUserMember || isProjectCreator || canEditProject();
  const canDeleteFile = canUploadFile; // Same permission as upload
  // Allow project creator, manager, or any member to create sub-projects
  const canCreateSubProject =
    isProjectCreator ||
    isProjectManager ||
    !!currentUserMember ||
    canEditProject();
  const {
    tasks,
    loading: tasksLoading,
    refetch: refetchTasks,
  } = useTasks({ projectId });
  const {
    subProjects,
    loading: subProjectsLoading,
    createSubProject: createSubProjectAPI,
    refetch: refetchSubProjects,
  } = useSubProjects(projectId);
  const [activeTab, setActiveTab] = useState<TabType>("tasks");
  const [viewType, setViewType] = useState<ViewType>("board");
  const [comments, setComments] = useState<Comment[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [previewFile, setPreviewFile] = useState<Attachment | null>(null);
  const [newComment, setNewComment] = useState("");
  const [tags, setTags] = useState<
    Array<{
      id: string;
      name: string;
      color?: string;
      backgroundColor?: string;
    }>
  >([]);
  const [isSubProjectModalOpen, setIsSubProjectModalOpen] = useState(false);
  const [isInviteMemberModalOpen, setIsInviteMemberModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState<
    Task["status"] | null
  >(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const { toasts, success, error, closeToast } = useToast();

  // Load comments and attachments from project data
  React.useEffect(() => {
    if (project) {
      if (project.comments) {
        setComments(project.comments as any);
      }
      if (project.attachments) {
        setAttachments(project.attachments as any);
      } else {
        // Fetch attachments separately if not in project data
        const loadAttachments = async () => {
          try {
            const { uploadAPI } = await import("../api/upload");
            const fetchedAttachments = await uploadAPI.getAttachments({
              projectId: project.id,
            });
            setAttachments(fetchedAttachments || []);
          } catch (err) {
            console.error("Failed to load attachments:", err);
            setAttachments([]);
          }
        };
        loadAttachments();
      }
    } else {
      setAttachments([]);
    }
  }, [project?.id]); // Only depend on project.id, not the whole project object

  // Refetch sub-projects when project ID changes
  React.useEffect(() => {
    if (project?.id) {
      refetchSubProjects();
    }
  }, [project?.id]); // Only depend on project.id

  const handleTaskDelete = async (taskId: string) => {
    try {
      await taskAPI.delete(taskId);
      await refetchTasks();
      success("Task deleted", "Task has been deleted successfully");
    } catch (err) {
      console.error("Failed to delete task:", err);
      error("Failed to delete task", "Please try again");
    }
  };

  const handleStatusChange = async (
    taskId: string,
    newStatus: Task["status"]
  ) => {
    try {
      await taskAPI.update(taskId, { statusId: newStatus } as any);
      await refetchTasks();
    } catch (err) {
      console.error("Failed to update status:", err);
      error("Failed to update status", "Please try again");
    }
  };

  const handleTaskUpdate = async (taskId: string, updates: Partial<Task>) => {
    try {
      await taskAPI.update(taskId, updates as any);
      await refetchTasks();
      success("Task updated", "Task has been updated successfully");
    } catch (err) {
      console.error("Failed to update task:", err);
      error("Failed to update task", "Please try again");
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsCreateTaskModalOpen(true);
  };

  const handleCreateOrUpdateTask = async (
    newTask: Omit<Task, "id" | "createdAt" | "comments">
  ) => {
    if (editingTask) {
      // Update existing task
      await handleTaskUpdate(editingTask.id, newTask);
      setEditingTask(null);
      setIsCreateTaskModalOpen(false);
      setCreateTaskStatus(null);
      return;
    }
    // Create new task
    await handleCreateTask(newTask);
  };

  const handleCreateTask = async (
    newTask: Omit<Task, "id" | "createdAt" | "comments">
  ) => {
    if (!project) return;
    try {
      // Map frontend priority to backend format
      const priorityMap: Record<string, string> = {
        low: "Low",
        medium: "Medium",
        high: "High",
        urgent: "Highest",
      };
      const backendPriority = priorityMap[newTask.priority] || "Medium";

      // Auto-assign to current user if no assignee is specified
      const assigneeId = newTask.assignee?.id || user?.id;

      await taskAPI.create({
        name: newTask.title,
        description: newTask.description || "",
        projectId: project.id,
        statusId: newTask.status, // This might need to be mapped to actual Status ObjectId
        priority: backendPriority,
        dueDate: newTask.dueDate,
        assigneeId: newTask.assignee?.id || assigneeId, // Use selected assignee or auto-assign to creator
        coordinatorIds: newTask.coordinators?.map((c) => c.id) || [],
      });
      await refetchTasks();
      success("Task created", `${newTask.title} has been created successfully`);
      setIsCreateTaskModalOpen(false);
      setCreateTaskStatus(null);
    } catch (err: any) {
      console.error("Failed to create task:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      error("Failed to create task", errorMessage);
    }
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    if (window.confirm("Are you sure you want to delete this project?")) {
      try {
        await projectAPI.delete(project.id);
        navigate(`/workspaces/${project.workspaceId}`);
      } catch (err) {
        console.error("Failed to delete project:", err);
        error("Failed to delete project", "Please try again");
      }
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !project) return;
    try {
      const newCommentData = await projectAPI.addComment(
        project.id,
        newComment
      );
      setComments([newCommentData, ...comments]);
      setNewComment("");
      success("Comment added", "Your comment has been posted");
    } catch (err: any) {
      console.error("Failed to add comment:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      error("Failed to add comment", errorMessage);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const handleCreateSubProject = async (data: {
    name: string;
    description: string;
  }) => {
    try {
      await createSubProjectAPI(data);
      await refetchSubProjects();
      success(
        "Sub-project created",
        `${data.name} has been created successfully`
      );
    } catch (err) {
      console.error("Failed to create sub-project:", err);
      error("Failed to create sub-project", "Please try again");
    }
  };

  const handleInviteMember = async (userId: string, role: string) => {
    if (!project) return;
    try {
      await projectAPI.addMember(project.id, {
        userId,
        roleId: role, // Backend expects roleId but we send role string
      });
      await refetchProject();
      success("Member invited", "Member has been added successfully");
    } catch (err: any) {
      console.error("Failed to invite member:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      error("Failed to invite member", errorMessage);
    }
  };

  const handleAddTag = async () => {
    if (!project) return;
    const tagName = prompt("Enter tag name:");
    if (!tagName || !tagName.trim()) return;

    try {
      const newTag = await projectAPI.addTag(project.id, {
        name: tagName.trim(),
      });
      setTags((prev) => [...prev, newTag]);
      success("Tag added", `Tag "${tagName}" has been added successfully`);
    } catch (err: any) {
      console.error("Failed to add tag:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      error("Failed to add tag", errorMessage);
    }
  };

  const handleRemoveTag = async (tagId: string) => {
    if (!project) return;
    if (!window.confirm("Remove this tag from project?")) return;

    try {
      await projectAPI.removeTag(project.id, tagId);
      setTags((prev) => prev.filter((tag) => tag.id !== tagId));
      success("Tag removed", "Tag has been removed successfully");
    } catch (err: any) {
      console.error("Failed to remove tag:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      error("Failed to remove tag", errorMessage);
    }
  };

  const handleUpdateProject = async (updates: Partial<Project>) => {
    if (!project) return;
    try {
      await projectAPI.update(project.id, {
        name: updates.name,
        description: updates.description,
        status: updates.status,
      });
      await refetchProject();
      success("Project updated", "Changes saved successfully");
    } catch (err: any) {
      console.error("Failed to update project:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      error("Failed to update project", errorMessage);
    }
  };

  const tabs = [
    { id: "tasks", label: "Tasks", icon: LayoutGrid },
    { id: "subprojects", label: "Sub-projects", icon: FolderTree },
    { id: "members", label: "Members", icon: Users },
    { id: "comments", label: "Comments", icon: MessageSquare },
    { id: "files", label: "Files", icon: Paperclip },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  // Show loading state
  if (projectLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading project...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-error mb-4">Project not found</p>
          <Button onClick={() => navigate("/workspaces")}>
            Back to Workspaces
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onClose={closeToast} />
      <div className="p-4 sm:p-6 md:p-8">
        {/* Breadcrumb */}
        {project && (
          <Breadcrumb
            items={[
              ...(workspace
                ? [
                    {
                      label: workspace.name,
                      path: `/workspaces/${workspace.id}`,
                    },
                  ]
                : []),
              ...(parentProject
                ? [
                    {
                      label: parentProject.name,
                      path: `/projects/${parentProject.id}`,
                    },
                  ]
                : []),
              { label: project.name },
            ]}
          />
        )}

        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                <h1 className="text-2xl sm:text-3xl font-bold wrap-break-word">
                  {project.name}
                </h1>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    project.status === "active"
                      ? "bg-success/10 text-success"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {project.status}
                </span>
              </div>
              <p className="text-muted-foreground mb-4">
                {project.description}
              </p>

              {/* Stats */}
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <LayoutGrid size={16} />
                  <span>{tasks.length} tasks</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users size={16} />
                  <span>{project.members?.length || 0} members</span>
                </div>
              </div>

              {/* Tags */}
              <div className="flex items-center gap-2 flex-wrap">
                {tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                    style={{
                      backgroundColor: tag.backgroundColor || undefined,
                      color: tag.color || undefined,
                    }}
                  >
                    <TagIcon size={12} />
                    {tag.name}
                    <Protected requirePermission={canEditProject}>
                      <Button
                        onClick={() => handleRemoveTag(tag.id)}
                        variant="ghost"
                        size="icon"
                        className="ml-1 h-auto w-auto p-0 hover:text-error transition-colors"
                      >
                        <X size={12} />
                      </Button>
                    </Protected>
                  </span>
                ))}
                <Protected requirePermission={canEditProject}>
                  <Button
                    onClick={handleAddTag}
                    variant="outline"
                    size="sm"
                    className="inline-flex items-center gap-1 px-2 py-1 border-dashed text-xs"
                  >
                    <Plus size={12} />
                    Add Tag
                  </Button>
                </Protected>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Protected requirePermission={canEditProject}>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Settings size={18} />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
              </Protected>
              <Protected requirePermission={canDeleteProject}>
                <Button
                  onClick={handleDeleteProject}
                  variant="destructive"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Trash2 size={18} />
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              </Protected>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as TabType)}
          className="mb-6 md:mb-8"
        >
          <TabsList className="border-b border-border bg-transparent p-0 h-auto w-full justify-start overflow-x-auto">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="pb-3 px-2 font-medium transition-colors relative flex items-center gap-2 whitespace-nowrap text-sm sm:text-base data-[state=active]:text-primary data-[state=inactive]:text-muted-foreground"
              >
                <tab.icon size={18} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Tasks Tab */}
          <TabsContent value="tasks">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Tasks</h2>
                <div className="flex items-center gap-2">
                  {/* View Switcher */}
                  <div className="flex items-center gap-2 bg-surface border border-border rounded-lg p-1">
                    <Button
                      onClick={() => setViewType("board")}
                      variant={viewType === "board" ? "default" : "ghost"}
                      size="icon"
                      className="h-8 w-8"
                      title="Board view"
                    >
                      <LayoutGrid size={20} />
                    </Button>
                    <Button
                      onClick={() => setViewType("list")}
                      variant={viewType === "list" ? "default" : "ghost"}
                      size="icon"
                      className="h-8 w-8"
                      title="List view"
                    >
                      <ListIcon size={20} />
                    </Button>
                    <Button
                      onClick={() => setViewType("calendar")}
                      variant={viewType === "calendar" ? "default" : "ghost"}
                      size="icon"
                      className="h-8 w-8"
                      title="Calendar view"
                    >
                      <CalendarIcon size={20} />
                    </Button>
                  </div>

                  <Protected requirePermission={canCreateTask}>
                    <Button
                      onClick={() => {
                        setCreateTaskStatus(null);
                        setIsCreateTaskModalOpen(true);
                      }}
                    >
                      <Plus size={20} />
                      New Task
                    </Button>
                  </Protected>
                </div>
              </div>

              {viewType === "board" && (
                <KanbanBoard
                  tasks={tasks}
                  onStatusChange={handleStatusChange}
                  onTaskClick={handleEditTask}
                  onTaskUpdate={handleTaskUpdate}
                  onTaskDelete={handleTaskDelete}
                  onCreateTask={(status) => {
                    setCreateTaskStatus(status);
                    setIsCreateTaskModalOpen(true);
                  }}
                />
              )}
              {viewType === "list" && (
                <TaskListView
                  tasks={tasks}
                  onTaskClick={handleEditTask}
                  onTaskUpdate={handleTaskUpdate}
                  onTaskDelete={handleTaskDelete}
                />
              )}
              {viewType === "calendar" && <CalendarView tasks={tasks} />}
            </div>
          </TabsContent>

          {/* Sub-projects Tab */}
          <TabsContent value="subprojects">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Sub-projects</h2>
              </div>

              {subProjectsLoading ? (
                <div className="flex items-center justify-center py-16">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : subProjects.length === 0 ? (
                <div className="text-center py-16 bg-card border border-border rounded-xl">
                  <FolderTree
                    size={64}
                    className="mx-auto text-muted-foreground mb-4 opacity-50"
                  />
                  <h3 className="text-xl font-semibold mb-2">
                    No sub-projects yet
                  </h3>
                  <p className="text-muted-foreground mb-6">
                    Break down this project into smaller sub-projects
                  </p>
                  <Button onClick={() => setIsSubProjectModalOpen(true)}>
                    Create First Sub-project
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Add Sub-project Card */}
                  {canCreateSubProject && (
                    <div
                      onClick={() => setIsSubProjectModalOpen(true)}
                      className="p-6 bg-card border-2 border-dashed border-border rounded-xl hover:border-primary/50 transition-all cursor-pointer group flex flex-col items-center justify-center min-h-[200px]"
                    >
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                        <Plus size={24} className="text-primary" />
                      </div>
                      <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">
                        Create Sub-project
                      </h3>
                      <p className="text-sm text-muted-foreground text-center">
                        Add a new sub-project to this project
                      </p>
                    </div>
                  )}

                  {subProjects.map((subProject) => {
                    // Debug: log sub-project data
                    if (process.env.NODE_ENV === "development") {
                      console.log("Sub-project:", subProject.name, {
                        tasksCount: (subProject as any).tasksCount,
                        tasksLength: subProject.tasks?.length,
                        membersLength: subProject.members?.length,
                        members: subProject.members,
                      });
                    }
                    return (
                      <div
                        key={subProject.id}
                        onClick={() => navigate(`/projects/${subProject.id}`)}
                        className="p-6 bg-card border border-border rounded-xl hover:border-primary/50 transition-all cursor-pointer group hover:shadow-lg"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center text-background">
                              <FolderTree size={20} />
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                                {subProject.name}
                              </h3>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full ${
                                  subProject.status === "active"
                                    ? "bg-success/10 text-success"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {subProject.status}
                              </span>
                            </div>
                          </div>
                        </div>

                        {subProject.description && (
                          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                            {subProject.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <LayoutGrid size={16} />
                            <span>
                              {(subProject as any).tasksCount ??
                                subProject.tasks?.length ??
                                0}{" "}
                              tasks
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Users size={16} />
                            <span>
                              {subProject.members?.length || 0} members
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            Created{" "}
                            {new Date(
                              subProject.createdAt
                            ).toLocaleDateString()}
                          </span>
                          <Button
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (!window.confirm("Delete this sub-project?"))
                                return;
                              try {
                                await projectAPI.delete(subProject.id);
                                await refetchSubProjects();
                                success(
                                  "Sub-project deleted",
                                  "Sub-project has been deleted successfully"
                                );
                              } catch (err) {
                                console.error(
                                  "Failed to delete sub-project:",
                                  err
                                );
                                error(
                                  "Failed to delete sub-project",
                                  "Please try again"
                                );
                              }
                            }}
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-error hover:bg-error/10 opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Members</h2>
                {canInviteNewMembers && (
                  <Button onClick={() => setIsInviteMemberModalOpen(true)}>
                    <Plus size={20} />
                    Add Member
                  </Button>
                )}
              </div>

              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left py-3 px-4 font-medium text-sm">
                          Member
                        </th>
                        <th className="text-left py-3 px-4 font-medium text-sm">
                          Role
                        </th>
                        <th className="text-left py-3 px-4 font-medium text-sm">
                          Joined
                        </th>
                        <th className="text-right py-3 px-4 font-medium text-sm">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {project.members?.map((member) => {
                        const user = member.user;
                        const displayName = user
                          ? user.firstName && user.lastName
                            ? `${user.firstName} ${user.lastName}`
                            : user.userName
                          : `User ${member.userId.substring(0, 8)}...`;
                        const displayEmail = user?.email || "No email";
                        const avatarInitial = user
                          ? (
                              user.firstName?.[0] ||
                              user.userName?.[0] ||
                              "?"
                            ).toUpperCase()
                          : member.userId[0]?.toUpperCase() || "?";

                        return (
                          <tr
                            key={member.userId}
                            className="hover:bg-muted/30 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                {user?.avatarUrl ? (
                                  <img
                                    src={user.avatarUrl}
                                    alt={displayName}
                                    className="w-10 h-10 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center text-background font-bold">
                                    {avatarInitial}
                                  </div>
                                )}
                                <div>
                                  <p className="font-medium">{displayName}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {displayEmail}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <RoleBadge role={member.projectRole} size="sm" />
                            </td>
                            <td className="py-3 px-4 text-sm text-muted-foreground">
                              {new Date(member.joinedAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {(() => {
                                const isCurrentUser =
                                  member.userId === currentUserId ||
                                  member.user?.id === currentUserId;
                                const isMemberCreator =
                                  project &&
                                  (project.createdBy === member.userId ||
                                    (typeof project.createdBy === "object" &&
                                      project.createdBy?.id ===
                                        member.userId) ||
                                    (typeof project.createdBy === "object" &&
                                      project.createdBy?._id ===
                                        member.userId));

                                console.log('Member action check:', {
                                  memberUserId: member.userId,
                                  currentUserId: currentUserId,
                                  isCurrentUser,
                                  isMemberCreator,
                                  canRemoveOtherMembers,
                                  canLeaveProject,
                                  isProjectCreator,
                                });

                                if (isCurrentUser) {
                                  // Current user can leave if they're not the creator
                                  if (canLeaveProject) {
                                    return (
                                      <Button
                                        onClick={async () => {
                                          if (
                                            !window.confirm(
                                              "Leave this project?"
                                            )
                                          )
                                            return;
                                          try {
                                            await projectAPI.removeMember(
                                              project.id,
                                              member.userId
                                            );
                                            success(
                                              "Left project",
                                              "You have left the project successfully"
                                            );
                                            navigate("/workspaces");
                                          } catch (err: any) {
                                            console.error(
                                              "Failed to leave project:",
                                              err
                                            );
                                            const errorMessage =
                                              err?.response?.data?.error ||
                                              err?.message ||
                                              "Please try again";
                                            error(
                                              "Failed to leave project",
                                              errorMessage
                                            );
                                          }
                                        }}
                                        variant="outline"
                                        size="sm"
                                        className="text-warning hover:bg-warning/10"
                                      >
                                        Leave
                                      </Button>
                                    );
                                  } else if (isProjectCreator) {
                                    return (
                                      <span className="text-xs text-muted-foreground">
                                        Transfer ownership first
                                      </span>
                                    );
                                  }
                                  // If project manager viewing self, show nothing
                                  return null;
                                } else if (
                                  canRemoveOtherMembers &&
                                  !isMemberCreator
                                ) {
                                  // Creator can remove other members (but not other creators)
                                  return (
                                    <Button
                                      onClick={async () => {
                                        if (
                                          !window.confirm(
                                            "Remove this member from project?"
                                          )
                                        )
                                          return;
                                        try {
                                          await projectAPI.removeMember(
                                            project.id,
                                            member.userId
                                          );
                                          success(
                                            "Member removed",
                                            "Member has been removed successfully"
                                          );
                                          await refetchProject();
                                        } catch (err: any) {
                                          console.error(
                                            "Failed to remove member:",
                                            err
                                          );
                                          const errorMessage =
                                            err?.response?.data?.error ||
                                            err?.message ||
                                            "Please try again";
                                          error(
                                            "Failed to remove member",
                                            errorMessage
                                          );
                                        }
                                      }}
                                      variant="outline"
                                      size="sm"
                                      className="text-error hover:bg-error/10"
                                    >
                                      Remove
                                    </Button>
                                  );
                                }
                                return null;
                              })()}
                            </td>
                          </tr>
                        );
                      })}
                      {(!project.members || project.members.length === 0) && (
                        <tr>
                          <td colSpan={4} className="py-8 text-center">
                            <div className="flex flex-col items-center gap-4">
                              <p className="text-muted-foreground">
                                No members yet
                              </p>
                              {canInviteNewMembers && (
                                <Button
                                  onClick={() =>
                                    setIsInviteMemberModalOpen(true)
                                  }
                                >
                                  <Plus size={18} />
                                  Invite First Member
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Comments Tab */}
          <TabsContent value="comments">
            <div>
              <h2 className="text-xl font-semibold mb-6">Comments</h2>

              <div className="space-y-4 mb-6">
                {comments.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <MessageSquare
                      size={48}
                      className="mx-auto mb-4 opacity-50"
                    />
                    <p>No comments yet. Be the first to comment!</p>
                  </div>
                ) : (
                  comments.map((comment) => {
                    const user = comment.user;
                    const displayName = user
                      ? user.firstName && user.lastName
                        ? `${user.firstName} ${user.lastName}`
                        : user.userName
                      : `User ${comment.userId.substring(0, 8)}...`;
                    const avatarInitial = user
                      ? (
                          user.firstName?.[0] ||
                          user.userName?.[0] ||
                          "?"
                        ).toUpperCase()
                      : comment.userId[0]?.toUpperCase() || "?";

                    return (
                      <div
                        key={comment.id}
                        className="flex gap-3 p-4 bg-card border border-border rounded-lg"
                      >
                        {user?.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={displayName}
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center text-background font-bold shrink-0">
                            {avatarInitial}
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold">{displayName}</p>
                            <span className="text-xs text-muted-foreground">
                              {new Date(comment.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm">{comment.content}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="bg-card border border-border rounded-lg p-4">
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment..."
                  className="w-full resize-none"
                  rows={3}
                />
                <div className="flex justify-end mt-3">
                  <Button onClick={handleAddComment}>Post Comment</Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Files Tab */}
          <TabsContent value="files">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Files & Attachments</h2>
                {canUploadFile && (
                  <label className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors cursor-pointer">
                    <Plus size={20} />
                    Upload File
                    <input
                      type="file"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || !project) return;
                        try {
                          const { uploadAPI } = await import("../api/upload");
                          await uploadAPI.uploadFile(file, {
                            projectId: project.id,
                          });
                          // Reload attachments
                          const fetchedAttachments =
                            await uploadAPI.getAttachments({
                              projectId: project.id,
                            });
                          setAttachments(fetchedAttachments || []);
                          success(
                            "File uploaded",
                            `${file.name} has been uploaded successfully`
                          );
                          // Reset input to allow uploading same file again
                          e.target.value = "";
                        } catch (err: any) {
                          console.error("Failed to upload file:", err);
                          const errorMessage =
                            err?.response?.data?.error ||
                            err?.message ||
                            "Please try again";
                          error("Failed to upload file", errorMessage);
                          // Reset input
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              {attachments.length === 0 ? (
                <div className="text-center py-12">
                  <Paperclip
                    size={48}
                    className="mx-auto mb-4 text-muted-foreground opacity-50"
                  />
                  <p className="text-muted-foreground mb-4">
                    No files uploaded yet
                  </p>
                  {canUploadFile ? (
                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors cursor-pointer">
                      <Plus size={18} />
                      Upload First File
                      <input
                        type="file"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !project) return;
                          try {
                            const { uploadAPI } = await import("../api/upload");
                            await uploadAPI.uploadFile(file, {
                              projectId: project.id,
                            });
                            // Reload attachments
                            const fetchedAttachments =
                              await uploadAPI.getAttachments({
                                projectId: project.id,
                              });
                            setAttachments(fetchedAttachments || []);
                            success(
                              "File uploaded",
                              `${file.name} has been uploaded successfully`
                            );
                            // Reset input
                            e.target.value = "";
                          } catch (err: any) {
                            console.error("Failed to upload file:", err);
                            const errorMessage =
                              err?.response?.data?.error ||
                              err?.message ||
                              "Please try again";
                            error("Failed to upload file", errorMessage);
                            // Reset input
                            e.target.value = "";
                          }
                        }}
                      />
                    </label>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      You don't have permission to upload files
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {attachments.map((file) => {
                    const user = file.user;
                    const displayName = user
                      ? user.firstName && user.lastName
                        ? `${user.firstName} ${user.lastName}`
                        : user.userName
                      : `User ${file.uploadedBy.substring(0, 8)}...`;

                    return (
                      <div
                        key={file.id}
                        className="p-4 bg-card border border-border rounded-lg hover:border-primary/50 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                            <Paperclip size={24} className="text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{file.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {file.size > 0
                                ? formatFileSize(file.size)
                                : "Unknown size"}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              By {displayName} •{" "}
                              {new Date(file.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3">
                          {file.url && (
                            <>
                              <Button
                                onClick={() => setPreviewFile(file)}
                                variant="outline"
                                size="sm"
                                className="flex-1"
                              >
                                <Eye size={14} />
                                View
                              </Button>
                              <Button
                                onClick={async () => {
                                  const downloadUrl =
                                    file.downloadUrl || file.url;
                                  if (
                                    !downloadUrl ||
                                    !downloadUrl.startsWith("http")
                                  ) {
                                    console.error(
                                      "Invalid file URL:",
                                      downloadUrl
                                    );
                                    return;
                                  }

                                  try {
                                    // Fetch the file and create a blob URL to ensure proper download
                                    const response = await fetch(downloadUrl);
                                    if (!response.ok) {
                                      console.error(
                                        "Failed to fetch file:",
                                        response.status
                                      );
                                      error(
                                        "Download failed",
                                        "Failed to download file. Please try again."
                                      );
                                      return;
                                    }

                                    const blob = await response.blob();
                                    const blobUrl =
                                      window.URL.createObjectURL(blob);

                                    // Create temporary link and trigger download with correct filename
                                    const link = document.createElement("a");
                                    link.href = blobUrl;
                                    link.download = file.name; // Use the original filename
                                    link.style.display = "none";
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);

                                    // Clean up blob URL after a short delay
                                    setTimeout(() => {
                                      window.URL.revokeObjectURL(blobUrl);
                                    }, 100);
                                  } catch (error) {
                                    console.error(
                                      "Error downloading file:",
                                      error
                                    );
                                    error(
                                      "Download failed",
                                      "Failed to download file. Please try again."
                                    );
                                  }
                                }}
                                variant="outline"
                                size="sm"
                                className="flex-1"
                              >
                                <Download size={14} />
                                Download
                              </Button>
                            </>
                          )}
                          {canDeleteFile && (
                            <Button
                              onClick={async () => {
                                if (!window.confirm("Delete this file?"))
                                  return;
                                try {
                                  const { uploadAPI } = await import(
                                    "../api/upload"
                                  );
                                  await uploadAPI.deleteFile(file.id);
                                  // Reload attachments
                                  const fetchedAttachments =
                                    await uploadAPI.getAttachments({
                                      projectId: project.id,
                                    });
                                  setAttachments(fetchedAttachments || []);
                                  success(
                                    "File deleted",
                                    "File has been deleted successfully"
                                  );
                                } catch (err) {
                                  console.error("Failed to delete file:", err);
                                  error(
                                    "Failed to delete file",
                                    "Please try again"
                                  );
                                }
                              }}
                              variant="outline"
                              size="sm"
                              className="text-error hover:bg-error/10"
                            >
                              <Trash2 size={14} />
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <ProjectSettings project={project} onUpdate={handleUpdateProject} />
          </TabsContent>
        </Tabs>
      </div>

      {/* File Preview Modal */}
      {previewFile && previewFile.url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-6xl h-full max-h-[90vh] bg-background rounded-lg shadow-xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <Paperclip size={20} className="text-primary" />
                <h3 className="text-lg font-semibold truncate">
                  {previewFile.name}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={async () => {
                    const downloadUrl =
                      previewFile.downloadUrl || previewFile.url;
                    if (!downloadUrl || !downloadUrl.startsWith("http")) {
                      console.error("Invalid file URL:", downloadUrl);
                      return;
                    }

                    try {
                      const response = await fetch(downloadUrl);
                      if (!response.ok) {
                        console.error("Failed to fetch file:", response.status);
                        return;
                      }

                      const blob = await response.blob();
                      const blobUrl = window.URL.createObjectURL(blob);

                      const link = document.createElement("a");
                      link.href = blobUrl;
                      link.download = previewFile.name;
                      link.style.display = "none";
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);

                      setTimeout(() => {
                        window.URL.revokeObjectURL(blobUrl);
                      }, 100);
                    } catch (error) {
                      console.error("Error downloading file:", error);
                    }
                  }}
                  variant="outline"
                  size="sm"
                >
                  <Download size={16} />
                  Download
                </Button>
                <Button
                  onClick={() => setPreviewFile(null)}
                  variant="ghost"
                  size="icon"
                  aria-label="Close"
                >
                  <X size={20} />
                </Button>
              </div>
            </div>

            {/* Preview Content */}
            <div className="flex-1 overflow-auto p-4">
              {previewFile.type?.startsWith("image/") ? (
                <div className="flex items-center justify-center h-full">
                  <img
                    src={previewFile.url}
                    alt={previewFile.name}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              ) : previewFile.type === "application/pdf" ? (
                <iframe
                  src={previewFile.url}
                  className="w-full h-full min-h-[600px] border border-border rounded"
                  title={previewFile.name}
                />
              ) : previewFile.type?.includes("text/") ||
                previewFile.name.endsWith(".txt") ? (
                <iframe
                  src={previewFile.url}
                  className="w-full h-full min-h-[600px] border border-border rounded"
                  title={previewFile.name}
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-8">
                  <Paperclip
                    size={48}
                    className="text-muted-foreground mb-4 opacity-50"
                  />
                  <p className="text-lg font-medium mb-2">
                    Preview not available
                  </p>
                  <p className="text-sm text-muted-foreground mb-4">
                    This file type cannot be previewed in the browser.
                  </p>
                  <Button
                    onClick={async () => {
                      const downloadUrl =
                        previewFile.downloadUrl || previewFile.url;
                      if (!downloadUrl || !downloadUrl.startsWith("http")) {
                        console.error("Invalid file URL:", downloadUrl);
                        return;
                      }

                      try {
                        const response = await fetch(downloadUrl);
                        if (!response.ok) {
                          console.error(
                            "Failed to fetch file:",
                            response.status
                          );
                          return;
                        }

                        const blob = await response.blob();
                        const blobUrl = window.URL.createObjectURL(blob);

                        const link = document.createElement("a");
                        link.href = blobUrl;
                        link.download = previewFile.name;
                        link.style.display = "none";
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);

                        setTimeout(() => {
                          window.URL.revokeObjectURL(blobUrl);
                        }, 100);
                      } catch (error) {
                        console.error("Error downloading file:", error);
                      }
                    }}
                  >
                    <Download size={18} />
                    Download to view
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <CreateSubProjectModal
        isOpen={isSubProjectModalOpen}
        onClose={() => setIsSubProjectModalOpen(false)}
        onSubmit={handleCreateSubProject}
        parentProjectName={project.name}
      />

      <InviteMemberModal
        isOpen={isInviteMemberModalOpen}
        onClose={() => setIsInviteMemberModalOpen(false)}
        onInvite={handleInviteMember}
        projectName={project.name}
      />

      {project && (
        <CreateTaskModal
          isOpen={isCreateTaskModalOpen}
          onClose={() => {
            setIsCreateTaskModalOpen(false);
            setCreateTaskStatus(null);
            setEditingTask(null);
          }}
          onCreate={handleCreateOrUpdateTask}
          projectId={project.id}
          initialStatus={createTaskStatus || undefined}
          initialData={editingTask || undefined}
        />
      )}
    </>
  );
};
