"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  User as UserIcon,
  Users as UsersIcon,
  Flag,
  Clock,
  Paperclip,
  MessageSquare,
  Tag as TagIcon,
  Plus,
  X,
  Send,
  Download,
  Trash2,
  Edit2,
  Check,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import type { Task, User, Comment } from "../types";
import { Protected } from "../components/Auth/Protected";
import { usePermissions } from "../hooks/usePermissions";
import { useTask } from "../hooks/useTasks";
import { taskAPI } from "../api/tasks";
import { uploadAPI } from "../api/upload";
import { projectAPI } from "../api/workspaces";
import { coordinatorAPI } from "../api/coordinators";
import { RoleBadge } from "../components/ui/RoleBadge";
import { TaskCoordinators } from "../components/Task/TaskCoordinators";
import { UserSelector } from "../components/Task/UserSelector";

interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  assignee?: User;
}

interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedBy: User;
  uploadedAt: string;
  url: string;
}

interface TaskComment extends Comment {
  mentions?: string[];
}

export const TaskDetailPage: React.FC = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { canEditTask, canDeleteTask } = usePermissions();
  const { task, loading: taskLoading, error: taskError, refetch: refetchTask } = useTask(taskId || "");

  const [subTasks, setSubTasks] = useState<SubTask[]>([]);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [collaborators, setCollaborators] = useState<User[]>([]);
  const [coordinators, setCoordinators] = useState<User[]>([]);

  const [newComment, setNewComment] = useState("");
  const [newSubTask, setNewSubTask] = useState("");
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editedDescription, setEditedDescription] = useState("");

  // Load comments, attachments, and subtasks from task data
  useEffect(() => {
    if (task) {
      setEditedDescription(task.description || "");
      if (task.comments) {
        setComments(task.comments as TaskComment[]);
      }
      if (task.attachments) {
        setAttachments(task.attachments.map(att => ({
          id: att.id,
          name: att.name,
          type: att.type,
          size: att.size,
          uploadedBy: att.user || att.uploadedBy,
          uploadedAt: att.uploadedAt,
          url: att.url,
        })));
      }
      // Load subtasks (tasks with parentId = task.id)
      if (task.subtasks) {
        setSubTasks(task.subtasks.map(st => ({
          id: st.id,
          title: st.title,
          completed: st.status === "done",
          assignee: st.assignee,
        })));
      }
      // Load collaborators (coordinators + assignee)
      const collabs: User[] = [];
      if (task.assignee) {
        collabs.push(task.assignee);
      }
      if (task.coordinators) {
        setCoordinators(task.coordinators);
        collabs.push(...task.coordinators);
      } else {
        setCoordinators([]);
      }
      setCollaborators(collabs);
    }
  }, [task]);

  // Load attachments separately if not in task data
  useEffect(() => {
    if (taskId && task) {
      const loadAttachments = async () => {
        try {
          const fetchedAttachments = await uploadAPI.getAttachments({ taskId });
          if (fetchedAttachments && fetchedAttachments.length > 0) {
            setAttachments(fetchedAttachments.map(att => ({
              id: att.id,
              name: att.name,
              type: att.type,
              size: att.size,
              uploadedBy: att.user || att.uploadedBy,
              uploadedAt: att.uploadedAt,
              url: att.url,
            })));
          }
        } catch (err) {
          console.error("Failed to load attachments:", err);
        }
      };
      loadAttachments();
    }
  }, [taskId, task?.id]);

  const priorityColors = {
    low: "bg-info/10 text-info border-info/30",
    medium: "bg-warning/10 text-warning border-warning/30",
    high: "bg-error/10 text-error border-error/30",
    urgent: "bg-error/20 text-error border-error/50",
  };

  const statusColors = {
    todo: "bg-muted text-muted-foreground",
    "in-progress": "bg-primary/10 text-primary",
    "in-review": "bg-accent/10 text-accent",
    done: "bg-success/10 text-success",
  };

  const handleStatusChange = async (newStatus: Task["status"]) => {
    if (!task) return;
    try {
      await taskAPI.update(task.id, { statusId: newStatus });
      refetchTask();
    } catch (err) {
      console.error("Failed to update status:", err);
      alert("Failed to update status");
    }
  };

  const handlePriorityChange = async (newPriority: Task["priority"]) => {
    if (!task) return;
    try {
      await taskAPI.update(task.id, { priority: newPriority });
      refetchTask();
    } catch (err) {
      console.error("Failed to update priority:", err);
      alert("Failed to update priority");
    }
  };

  const handleDueDateChange = async (newDueDate: string) => {
    if (!task) return;
    try {
      await taskAPI.update(task.id, { dueDate: newDueDate });
      refetchTask();
    } catch (err) {
      console.error("Failed to update due date:", err);
      alert("Failed to update due date");
    }
  };

  const handleStartDateChange = async (newStartDate: string) => {
    if (!task) return;
    try {
      await taskAPI.update(task.id, { startDate: newStartDate });
      refetchTask();
    } catch (err) {
      console.error("Failed to update start date:", err);
      alert("Failed to update start date");
    }
  };

  const handleImportanceChange = async (importanceId: string) => {
    if (!task) return;
    try {
      await taskAPI.update(task.id, { importanceId });
      refetchTask();
    } catch (err) {
      console.error("Failed to update importance:", err);
      alert("Failed to update importance");
    }
  };

  // Format date for HTML5 date input (YYYY-MM-DD)
  const formatDateForInput = (dateString: string | null | undefined): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "";
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    } catch {
      return "";
    }
  };

  const handleAddSubTask = async () => {
    if (!newSubTask.trim() || !task) return;
    try {
      await taskAPI.create({
        name: newSubTask,
        projectId: task.projectId,
        parentId: task.id,
      });
      refetchTask();
      setNewSubTask("");
    } catch (err) {
      console.error("Failed to create subtask:", err);
      alert("Failed to create subtask");
    }
  };

  const handleToggleSubTask = async (subTaskId: string) => {
    const subTask = subTasks.find(st => st.id === subTaskId);
    if (!subTask) return;
    try {
      const newStatus = subTask.completed ? "todo" : "done";
      await taskAPI.update(subTaskId, { statusId: newStatus });
      refetchTask();
    } catch (err) {
      console.error("Failed to update subtask:", err);
      alert("Failed to update subtask");
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !task) return;
    try {
      const newCommentData = await taskAPI.addComment(task.id, newComment);
      setComments([...comments, newCommentData as TaskComment]);
      setNewComment("");
      refetchTask();
    } catch (err) {
      console.error("Failed to add comment:", err);
      alert("Failed to add comment");
    }
  };

  const [tags, setTags] = useState<Array<{ id: string; name: string; color?: string; backgroundColor?: string }>>([]);

  // Load tags when task changes
  useEffect(() => {
    if (task?.id) {
      const loadTags = async () => {
        try {
          const fetchedTags = await taskAPI.getTags(task.id);
          setTags(fetchedTags || []);
        } catch (err) {
          console.error("Failed to load tags:", err);
          setTags([]);
        }
      };
      loadTags();
    } else {
      setTags([]);
    }
  }, [task?.id]);

  const handleAddTag = async (tagName: string) => {
    if (!task) return;
    if (!tagName || !tagName.trim()) return;
    
    try {
      const newTag = await taskAPI.addTag(task.id, { name: tagName.trim() });
      setTags((prev) => [...prev, newTag]);
      refetchTask();
    } catch (err: any) {
      console.error("Failed to add tag:", err);
      const errorMessage = err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to add tag: ${errorMessage}`);
    }
  };

  const handleRemoveTag = async (tagId: string) => {
    if (!task) return;
    if (!window.confirm("Remove this tag from task?")) return;
    
    try {
      await taskAPI.removeTag(task.id, tagId);
      setTags((prev) => prev.filter((tag) => tag.id !== tagId));
      refetchTask();
    } catch (err: any) {
      console.error("Failed to remove tag:", err);
      const errorMessage = err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to remove tag: ${errorMessage}`);
    }
  };

  const handleAddCoordinator = async (userId: string) => {
    if (!task) return;
    try {
      await coordinatorAPI.addCoordinator(task.id, userId);
      // Reload coordinators
      const updatedCoordinators = await coordinatorAPI.getCoordinators(task.id);
      setCoordinators(updatedCoordinators);
      refetchTask();
    } catch (err: any) {
      console.error("Failed to add coordinator:", err);
      const errorMessage = err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to add coordinator: ${errorMessage}`);
    }
  };

  const handleRemoveCoordinator = async (userId: string) => {
    if (!task) return;
    try {
      await coordinatorAPI.removeCoordinator(task.id, userId);
      setCoordinators((prev) => prev.filter((c) => c.id !== userId));
      refetchTask();
    } catch (err: any) {
      console.error("Failed to remove coordinator:", err);
      const errorMessage = err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to remove coordinator: ${errorMessage}`);
    }
  };

  const handleSaveDescription = async () => {
    if (!task) return;
    try {
      await taskAPI.update(task.id, { description: editedDescription });
      setIsEditingDescription(false);
      refetchTask();
    } catch (err) {
      console.error("Failed to update description:", err);
      alert("Failed to update description");
    }
  };

  const handleDeleteTask = async () => {
    if (!task) return;
    if (window.confirm("Are you sure you want to delete this task?")) {
      try {
        await taskAPI.delete(task.id);
        navigate(`/projects/${task.projectId}`);
      } catch (err) {
        console.error("Failed to delete task:", err);
        alert("Failed to delete task");
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const completedSubTasks = subTasks.filter((st) => st.completed).length;
  const progressPercentage =
    subTasks.length > 0 ? (completedSubTasks / subTasks.length) * 100 : 0;

  // Show loading state
  if (taskLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading task...</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (taskError || !task) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle size={64} className="mx-auto text-error mb-4 opacity-50" />
          <h3 className="text-xl font-semibold mb-2 text-error">Error loading task</h3>
          <p className="text-muted-foreground mb-6">{taskError || "Task not found"}</p>
          <button
            onClick={() => navigate(projectId ? `/projects/${projectId}` : "/dashboard")}
            className="px-6 py-3 bg-primary text-background rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            {projectId ? "Back to Project" : "Back to Dashboard"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate(`/projects/${task.projectId}`)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4"
            >
              <ArrowLeft size={16} />
              Back to Project
            </button>

            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">{task.title}</h1>
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      statusColors[task.status]
                    }`}
                  >
                    {task.status.replace("-", " ")}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      priorityColors[task.priority]
                    }`}
                  >
                    {task.priority}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Created {new Date(task.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <Protected requirePermission={canDeleteTask}>
                <button
                  onClick={handleDeleteTask}
                  className="flex items-center gap-2 px-4 py-2 border border-error/50 text-error rounded-lg hover:bg-error/10 transition-colors"
                >
                  <Trash2 size={18} />
                  Delete
                </button>
              </Protected>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Description */}
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Description</h2>
                  <Protected requirePermission={canEditTask}>
                    {!isEditingDescription && (
                      <button
                        onClick={() => setIsEditingDescription(true)}
                        className="text-sm text-primary hover:underline"
                      >
                        Edit
                      </button>
                    )}
                  </Protected>
                </div>
                {isEditingDescription ? (
                  <div>
                    <textarea
                      value={editedDescription}
                      onChange={(e) => setEditedDescription(e.target.value)}
                      className="w-full px-4 py-3 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                      rows={6}
                    />
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={handleSaveDescription}
                        className="px-4 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingDescription(false);
                          setEditedDescription(task.description || "");
                        }}
                        className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {task.description || "No description provided"}
                  </p>
                )}
              </div>

              {/* Sub-tasks */}
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Sub-tasks</h2>
                  <span className="text-sm text-muted-foreground">
                    {completedSubTasks} of {subTasks.length} completed
                  </span>
                </div>

                {subTasks.length > 0 && (
                  <div className="mb-4">
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2 mb-4">
                  {subTasks.map((subTask) => (
                    <div
                      key={subTask.id}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <button
                        onClick={() => handleToggleSubTask(subTask.id)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                          subTask.completed
                            ? "bg-primary border-primary"
                            : "border-border hover:border-primary"
                        }`}
                      >
                        {subTask.completed && (
                          <Check size={14} className="text-background" />
                        )}
                      </button>
                      <span
                        className={`flex-1 ${
                          subTask.completed
                            ? "line-through text-muted-foreground"
                            : ""
                        }`}
                      >
                        {subTask.title}
                      </span>
                      {subTask.assignee && (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 gradient-primary rounded-full flex items-center justify-center text-background text-xs font-bold">
                            {subTask.assignee.name[0].toUpperCase()}
                          </div>
                        </div>
                      )}
                      <Protected requirePermission={canEditTask}>
                        <button
                          onClick={() =>
                            setSubTasks(
                              subTasks.filter((st) => st.id !== subTask.id)
                            )
                          }
                          className="opacity-0 group-hover:opacity-100 text-error hover:bg-error/10 p-1 rounded transition-all"
                        >
                          <X size={16} />
                        </button>
                      </Protected>
                    </div>
                  ))}
                </div>

                <Protected requirePermission={canEditTask}>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSubTask}
                      onChange={(e) => setNewSubTask(e.target.value)}
                      onKeyPress={(e) =>
                        e.key === "Enter" && handleAddSubTask()
                      }
                      placeholder="Add a sub-task..."
                      className="flex-1 px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                    />
                    <button
                      onClick={handleAddSubTask}
                      className="px-4 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </Protected>
              </div>

              {/* Attachments */}
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Paperclip size={20} />
                    Attachments ({attachments.length})
                  </h2>
                  <Protected requirePermission={canEditTask}>
                    <button className="flex items-center gap-2 px-3 py-1 text-sm bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors">
                      <Plus size={16} />
                      Upload
                    </button>
                  </Protected>
                </div>

                <div className="space-y-3">
                  {attachments.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                        <Paperclip size={20} className="text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(file.size)} • {file.uploadedBy.name} •{" "}
                          {new Date(file.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-2 hover:bg-background rounded transition-colors">
                          <Download size={16} />
                        </button>
                        <Protected requirePermission={canEditTask}>
                          <button className="p-2 text-error hover:bg-error/10 rounded transition-colors">
                            <Trash2 size={16} />
                          </button>
                        </Protected>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comments */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                  <MessageSquare size={20} />
                  Comments ({comments.length})
                </h2>

                <div className="space-y-4 mb-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="flex gap-3">
                      <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background text-sm font-bold shrink-0">
                        {comment.author.name[0].toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold">
                            {comment.author.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(comment.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">
                          {comment.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border pt-4">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment... (Use @ to mention someone)"
                    className="w-full px-4 py-3 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                    rows={3}
                  />
                  <div className="flex justify-between items-center mt-3">
                    <p className="text-xs text-muted-foreground">
                      Tip: Use @username to mention and notify team members
                    </p>
                    <button
                      onClick={handleAddComment}
                      className="flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors"
                    >
                      <Send size={16} />
                      Send
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Status */}
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3">Status</h3>
                <Protected
                  requirePermission={canEditTask}
                  fallback={
                    <span
                      className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                        statusColors[task.status]
                      }`}
                    >
                      {task.status.replace("-", " ")}
                    </span>
                  }
                >
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(e.target.value as Task["status"])
                    }
                    className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="in-review">In Review</option>
                    <option value="done">Done</option>
                  </select>
                </Protected>
              </div>

              {/* Priority */}
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3">Priority</h3>
                <Protected
                  requirePermission={canEditTask}
                  fallback={
                    <span
                      className={`block px-3 py-2 rounded-lg text-sm font-medium border ${
                        priorityColors[task.priority]
                      }`}
                    >
                      {task.priority}
                    </span>
                  }
                >
                  <select
                    value={task.priority}
                    onChange={(e) =>
                      handlePriorityChange(e.target.value as Task["priority"])
                    }
                    className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </Protected>
              </div>

              {/* Assignee */}
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <UserIcon size={16} />
                  Assignee
                </h3>
                {task.assignee ? (
                  <div className="flex items-center gap-3">
                    {task.assignee.avatarUrl ? (
                      <img
                        src={task.assignee.avatarUrl}
                        alt={task.assignee.firstName && task.assignee.lastName
                          ? `${task.assignee.firstName} ${task.assignee.lastName}`
                          : task.assignee.userName || task.assignee.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center text-background font-bold">
                        {(task.assignee.firstName?.[0] || task.assignee.userName?.[0] || task.assignee.name?.[0] || "?").toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sm">
                        {task.assignee.firstName && task.assignee.lastName
                          ? `${task.assignee.firstName} ${task.assignee.lastName}`
                          : task.assignee.userName || task.assignee.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {task.assignee.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No assignee</p>
                )}
                <Protected requirePermission={canEditTask}>
                  <div className="mt-3">
                    <UserSelector
                      selectedUser={task.assignee || null}
                      onSelect={handleChangeAssignee}
                      placeholder="Select assignee..."
                      excludeUserIds={coordinators.map((c) => c.id)}
                    />
                  </div>
                </Protected>
              </div>

              {/* Collaborators */}
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <UsersIcon size={16} />
                  Collaborators
                </h3>
                <div className="space-y-2 mb-3">
                  {collaborators.map((collaborator) => (
                    <div
                      key={collaborator.id}
                      className="flex items-center gap-2"
                    >
                      <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background text-xs font-bold">
                        {collaborator.name[0].toUpperCase()}
                      </div>
                      <span className="text-sm">{collaborator.name}</span>
                    </div>
                  ))}
                </div>
                <Protected requirePermission={canEditTask}>
                  <button className="w-full px-3 py-2 text-sm border border-dashed border-border hover:border-primary rounded-lg text-muted-foreground hover:text-foreground transition-colors">
                    <Plus size={14} className="inline mr-1" />
                    Add Collaborator
                  </button>
                </Protected>
              </div>

              {/* Importance */}
              {importanceLevels.length > 0 && (
                <div className="bg-card border border-border rounded-xl p-4">
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Flag size={16} />
                    Importance
                  </h3>
                  <Protected requirePermission={canEditTask}>
                    <select
                      value={task.importanceId || ""}
                      onChange={(e) => handleImportanceChange(e.target.value)}
                      className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                    >
                      <option value="">No importance</option>
                      {importanceLevels.map((importance) => (
                        <option key={importance.id} value={importance.id}>
                          {importance.name}
                        </option>
                      ))}
                    </select>
                  </Protected>
                  {!canEditTask() && (
                    <p className="text-sm text-muted-foreground mt-2">
                      {importanceLevels.find((i) => i.id === task.importanceId)?.name || "No importance"}
                    </p>
                  )}
                </div>
              )}

              {/* Coordinators */}
              <div className="bg-card border border-border rounded-xl p-4">
                <TaskCoordinators
                  coordinators={coordinators}
                  onAdd={handleAddCoordinator}
                  onRemove={handleRemoveCoordinator}
                  canEdit={canEditTask()}
                />
              </div>

              {/* Dates */}
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Calendar size={16} />
                  Dates
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={formatDateForInput(task.startDate)}
                      disabled={!canEditTask()}
                      onChange={(e) => handleStartDateChange(e.target.value)}
                      className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={formatDateForInput(task.dueDate)}
                      disabled={!canEditTask()}
                      onChange={(e) => handleDueDateChange(e.target.value)}
                      className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="bg-card border border-border rounded-xl p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <TagIcon size={16} />
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-xs"
                      style={{
                        backgroundColor: tag.backgroundColor || undefined,
                        color: tag.color || undefined,
                      }}
                    >
                      {tag.name}
                      <Protected requirePermission={canEditTask}>
                        <button
                          onClick={() => handleRemoveTag(tag.id)}
                          className="hover:text-error transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </Protected>
                    </span>
                  ))}
                  {tags.length === 0 && (
                    <p className="text-sm text-muted-foreground">No tags</p>
                  )}
                </div>
                <Protected requirePermission={canEditTask}>
                  <button
                    onClick={() => {
                      const tagName = prompt("Enter tag name:");
                      if (tagName) handleAddTag(tagName);
                    }}
                    className="w-full px-3 py-2 text-sm border border-dashed border-border hover:border-primary rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Plus size={14} className="inline mr-1" />
                    Add Tag
                  </button>
                </Protected>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
};
