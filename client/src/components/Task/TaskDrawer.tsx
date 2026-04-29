"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import {
  X,
  Calendar,
  User as UserIcon,
  Flag,
  Paperclip,
  MessageSquare,
  Tag as TagIcon,
  Plus,
  Send,
  Check,
  Trash2,
  Download,
} from "lucide-react";
import type { Task, User, Comment } from "../../types";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { UserSelector } from "./UserSelector";
import { taskAPI } from "../../api/tasks";
import { projectAPI } from "../../api/workspaces";
import { uploadAPI } from "../../api/upload";

interface TaskDrawerProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate?: (taskId: string, updates: Partial<Task>) => void;
  onDelete?: (taskId: string) => void;
}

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
  uploadedBy: User | string;
  uploadedAt: string;
  url: string;
  downloadUrl?: string;
}

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
}) => {
  const { canEditTask, canDeleteTask } = usePermissions();

  const [localTask, setLocalTask] = useState<Task | null>(task);
  const [subTasks, setSubTasks] = useState<SubTask[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);

  const [newComment, setNewComment] = useState("");
  const [newSubTask, setNewSubTask] = useState("");
  const [importanceLevels, setImportanceLevels] = useState<
    Array<{
      id: string;
      name: string;
      color?: string;
      backgroundColor?: string;
    }>
  >([]);
  const [tags, setTags] = useState<
    Array<{
      id: string;
      name: string;
      color?: string;
      backgroundColor?: string;
    }>
  >([]);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  // Format date for HTML5 date input (yyyy-MM-dd)
  const formatDateForInput = (
    dateString: string | null | undefined,
  ): string => {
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
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editedDescription, setEditedDescription] = useState("");

  // Load importance levels from project
  useEffect(() => {
    const loadImportanceLevels = async () => {
      if (localTask?.projectId) {
        try {
          const data = await projectAPI.getStatusAndImportanceGroups(
            localTask.projectId,
          );
          setImportanceLevels(data.importanceLevels || []);
        } catch (err) {
          console.error("Failed to load importance levels:", err);
          setImportanceLevels([]);
        }
      }
    };
    loadImportanceLevels();
  }, [localTask?.projectId]);

  // Load tags when task changes
  useEffect(() => {
    const loadTags = async () => {
      if (localTask?.id) {
        try {
          const fetchedTags = await taskAPI.getTags(localTask.id);
          setTags(fetchedTags || []);
        } catch (err) {
          console.error("Failed to load tags:", err);
          setTags([]);
        }
      }
    };
    loadTags();
  }, [localTask?.id]);

  useEffect(() => {
    if (task) {
      setLocalTask(task);
      setEditedDescription(task.description || "");
      setComments(task.comments || []);
      if (task.attachments) {
        setAttachments(
          task.attachments.map((att) => ({
            id: att.id,
            name: att.name,
            type: att.type,
            size: att.size ?? 0,
            uploadedBy: att.user || att.uploadedBy,
            uploadedAt: att.uploadedAt,
            url: att.url,
          })),
        );
      }
    }
  }, [task]);

  useEffect(() => {
    const loadAttachments = async () => {
      if (!localTask?.id) return;
      try {
        const fetchedAttachments = await uploadAPI.getAttachments({
          taskId: localTask.id,
        });
        setAttachments(
          (fetchedAttachments || []).map((att) => ({
            id: att.id,
            name: att.name,
            type: att.type,
            size: att.size ?? 0,
            uploadedBy: att.user || att.uploadedBy,
            uploadedAt: att.uploadedAt,
            url: att.url,
            downloadUrl: att.downloadUrl,
          })),
        );
      } catch (err) {
        console.error("Failed to load attachments:", err);
      }
    };
    loadAttachments();
  }, [localTask?.id]);

  if (!isOpen || !localTask) return null;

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

  const handleUpdate = async (updates: Partial<Task>) => {
    if (!localTask) return;
    const updated = { ...localTask, ...updates };
    setLocalTask(updated);
    try {
      const result = await taskAPI.update(localTask.id, updates as any);

      // Log any warnings
      if (result.warnings && result.warnings.length > 0) {
        console.warn("Task update warnings:", result.warnings);
      }

      onUpdate?.(localTask.id, updates);
    } catch (err) {
      console.error("Failed to update task:", err);
      // Revert on error
      setLocalTask(localTask);
    }
  };

  const handleChangeAssignee = async (newAssignee: User | null) => {
    if (!localTask) return;
    await handleUpdate({ assignee: newAssignee || undefined });
  };

  const handleAddTag = async (tagName: string) => {
    if (!localTask) return;
    if (!tagName || !tagName.trim()) return;

    try {
      const newTag = await taskAPI.addTag(localTask.id, {
        name: tagName.trim(),
      });
      setTags((prev) => [...prev, newTag]);
      // Update local task to reflect the change
      const updatedTags = [...(localTask.tags || []), newTag.name];
      setLocalTask({ ...localTask, tags: updatedTags });
      onUpdate?.(localTask.id, { tags: updatedTags });
    } catch (err: any) {
      console.error("Failed to add tag:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to add tag: ${errorMessage}`);
    }
  };

  const handleRemoveTag = async (tagId: string) => {
    if (!localTask) return;
    if (!window.confirm("Remove this tag from task?")) return;

    try {
      await taskAPI.removeTag(localTask.id, tagId);
      const tagToRemove = tags.find((t) => t.id === tagId);
      setTags((prev) => prev.filter((tag) => tag.id !== tagId));
      // Update local task to reflect the change
      if (tagToRemove) {
        const updatedTags =
          localTask.tags?.filter((t) => t !== tagToRemove.name) || [];
        setLocalTask({ ...localTask, tags: updatedTags });
        onUpdate?.(localTask.id, { tags: updatedTags });
      }
    } catch (err: any) {
      console.error("Failed to remove tag:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to remove tag: ${errorMessage}`);
    }
  };

  const handleAddSubTask = () => {
    if (!newSubTask.trim()) return;
    const subTask: SubTask = {
      id: `st${Date.now()}`,
      title: newSubTask,
      completed: false,
    };
    setSubTasks([...subTasks, subTask]);
    setNewSubTask("");
  };

  const handleToggleSubTask = (subTaskId: string) => {
    setSubTasks(
      subTasks.map((st) =>
        st.id === subTaskId ? { ...st, completed: !st.completed } : st,
      ),
    );
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    const author = localTask.assignee;
    if (!author) return;
    const comment: Comment = {
      id: `c${Date.now()}`,
      userId: author.id,
      author,
      content: newComment,
      createdAt: new Date().toISOString(),
    };
    setComments([...comments, comment]);
    setNewComment("");
  };

  const handleSaveDescription = () => {
    handleUpdate({ description: editedDescription });
    setIsEditingDescription(false);
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      onDelete?.(localTask.id);
      onClose();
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

  const handleUploadAttachment = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file || !localTask?.id) return;
    try {
      await uploadAPI.uploadFile(file, { taskId: localTask.id });
      const fetchedAttachments = await uploadAPI.getAttachments({
        taskId: localTask.id,
      });
      setAttachments(
        (fetchedAttachments || []).map((att) => ({
          id: att.id,
          name: att.name,
          type: att.type,
          size: att.size ?? 0,
          uploadedBy: att.user || att.uploadedBy,
          uploadedAt: att.uploadedAt,
          url: att.url,
          downloadUrl: att.downloadUrl,
        })),
      );
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to upload file: ${errorMessage}`);
    } finally {
      event.target.value = "";
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!window.confirm("Delete this attachment?")) return;
    try {
      await uploadAPI.deleteFile(attachmentId);
      setAttachments((prev) => prev.filter((file) => file.id !== attachmentId));
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      alert(`Failed to delete file: ${errorMessage}`);
    }
  };

  const handleDownloadAttachment = async (file: Attachment) => {
    const downloadUrl = file.downloadUrl || file.url;
    if (!downloadUrl || !downloadUrl.startsWith("http")) {
      alert("Invalid file URL");
      return;
    }
    try {
      const response = await fetch(downloadUrl);
      if (!response.ok) {
        alert("Failed to download file");
        return;
      }
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = file.name;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
    } catch {
      alert("Failed to download file");
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 h-screen w-full md:w-[600px] lg:w-[700px] bg-background border-l border-border z-50 overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-background/95 backdrop-blur-sm border-b border-border p-6 z-10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={localTask.title}
                onChange={(e) => handleUpdate({ title: e.target.value })}
                disabled={!canEditTask()}
                className="w-full text-2xl font-bold bg-transparent border-none focus:outline-none focus:ring-0 disabled:opacity-100"
              />
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColors[localTask.status]}`}
                >
                  {localTask.status.replace("-", " ")}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${priorityColors[localTask.priority]}`}
                >
                  {localTask.priority}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors shrink-0"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground">
                DESCRIPTION
              </h3>
              <Protected requirePermission={canEditTask}>
                {!isEditingDescription && (
                  <button
                    onClick={() => setIsEditingDescription(true)}
                    className="text-xs text-primary hover:underline"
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
                  rows={4}
                />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={handleSaveDescription}
                    className="px-3 py-1.5 text-sm bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingDescription(false);
                      setEditedDescription(localTask.description || "");
                    }}
                    className="px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {localTask.description || "No description provided"}
              </p>
            )}
          </div>

          {/* Status & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-2">
                STATUS
              </label>
              <Protected
                requirePermission={canEditTask}
                fallback={
                  <span
                    className={`block px-3 py-2 rounded-lg text-sm font-medium ${statusColors[localTask.status]}`}
                  >
                    {localTask.status.replace("-", " ")}
                  </span>
                }
              >
                <select
                  value={localTask.status}
                  onChange={(e) =>
                    handleUpdate({ status: e.target.value as Task["status"] })
                  }
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="in-review">In Review</option>
                  <option value="done">Done</option>
                </select>
              </Protected>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-2">
                PRIORITY
              </label>
              <Protected
                requirePermission={canEditTask}
                fallback={
                  <span
                    className={`block px-3 py-2 rounded-lg text-sm font-medium border ${priorityColors[localTask.priority]}`}
                  >
                    {localTask.priority}
                  </span>
                }
              >
                <select
                  value={localTask.priority}
                  onChange={(e) =>
                    handleUpdate({
                      priority: e.target.value as Task["priority"],
                    })
                  }
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </Protected>
            </div>
          </div>

          {/* Assignee */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-2">
              <UserIcon size={14} />
              ASSIGNEE
            </label>
            <Protected requirePermission={canEditTask}>
              <UserSelector
                selectedUser={localTask.assignee || null}
                onSelect={handleChangeAssignee}
                placeholder="Select assignee..."
                excludeUserIds={localTask.coordinators?.map((c) => c.id) || []}
              />
            </Protected>
            {!canEditTask() && (
              <>
                {localTask.assignee ? (
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    {localTask.assignee.avatarUrl ? (
                      <img
                        src={localTask.assignee.avatarUrl}
                        alt={
                          localTask.assignee.firstName &&
                          localTask.assignee.lastName
                            ? `${localTask.assignee.firstName} ${localTask.assignee.lastName}`
                            : localTask.assignee.userName
                        }
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center text-background font-bold">
                        {localTask.assignee.userName?.[0]?.toUpperCase() || "?"}
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-sm">
                        {localTask.assignee.firstName &&
                        localTask.assignee.lastName
                          ? `${localTask.assignee.firstName} ${localTask.assignee.lastName}`
                          : localTask.assignee.userName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {localTask.assignee.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
                    No assignee
                  </p>
                )}
              </>
            )}
          </div>

          {/* Importance */}
          {importanceLevels.length > 0 && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                <Flag size={14} />
                IMPORTANCE
              </label>
              <Protected requirePermission={canEditTask}>
                <select
                  value={localTask.importanceId || ""}
                  onChange={(e) =>
                    handleUpdate({ importanceId: e.target.value || undefined })
                  }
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
                <p className="text-sm text-muted-foreground mt-2 px-3 py-2 bg-muted/30 rounded-lg">
                  {importanceLevels.find((i) => i.id === localTask.importanceId)
                    ?.name || "No importance"}
                </p>
              )}
            </div>
          )}

          {/* Dates */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-2">
              <Calendar size={14} />
              DATES
            </label>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formatDateForInput(localTask.startDate)}
                  disabled={!canEditTask()}
                  onChange={(e) =>
                    handleUpdate({ startDate: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm disabled:opacity-50"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  value={formatDateForInput(localTask.dueDate)}
                  disabled={!canEditTask()}
                  onChange={(e) =>
                    handleUpdate({ dueDate: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-2">
              <TagIcon size={14} />
              TAGS
            </label>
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
                  <button
                    onClick={() => handleRemoveTag(tag.id)}
                    className="hover:text-error transition-colors"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              {tags.length === 0 && (
                <p className="text-sm text-muted-foreground">No tags</p>
              )}
            </div>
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
          </div>

          {/* Sub-tasks */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-muted-foreground">
                SUB-TASKS
              </h3>
              <span className="text-xs text-muted-foreground">
                {completedSubTasks} of {subTasks.length}
              </span>
            </div>

            {subTasks.length > 0 && (
              <div className="mb-3">
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2 mb-3">
              {subTasks.map((subTask) => (
                <div
                  key={subTask.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group"
                >
                  <button
                    onClick={() => handleToggleSubTask(subTask.id)}
                    className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors shrink-0 ${
                      subTask.completed
                        ? "bg-primary border-primary"
                        : "border-border hover:border-primary"
                    }`}
                  >
                    {subTask.completed && (
                      <Check size={12} className="text-background" />
                    )}
                  </button>
                  <span
                    className={`flex-1 text-sm ${
                      subTask.completed
                        ? "line-through text-muted-foreground"
                        : ""
                    }`}
                  >
                    {subTask.title}
                  </span>
                  <Protected requirePermission={canEditTask}>
                    <button
                      onClick={() =>
                        setSubTasks(
                          subTasks.filter((st) => st.id !== subTask.id),
                        )
                      }
                      className="opacity-0 group-hover:opacity-100 text-error hover:bg-error/10 p-1 rounded transition-all"
                    >
                      <X size={14} />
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
                  onKeyDown={(e) => e.key === "Enter" && handleAddSubTask()}
                  placeholder="Add a sub-task..."
                  className="flex-1 px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                />
                <button
                  onClick={handleAddSubTask}
                  className="px-3 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </Protected>
          </div>

          {/* Attachments */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-muted-foreground flex items-center gap-2">
                <Paperclip size={14} />
                ATTACHMENTS ({attachments.length})
              </h3>
              <button
                onClick={() => uploadInputRef.current?.click()}
                className="text-xs text-primary hover:underline"
              >
                Upload
              </button>
              <input
                ref={uploadInputRef}
                type="file"
                className="hidden"
                onChange={handleUploadAttachment}
              />
            </div>

            {attachments.length > 0 ? (
              <div className="space-y-2">
                {attachments.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors group"
                  >
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                      <Paperclip size={16} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleDownloadAttachment(file)}
                        className="p-1.5 hover:bg-background rounded transition-colors"
                      >
                        <Download size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteAttachment(file.id)}
                        className="p-1.5 text-error hover:bg-error/10 rounded transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No attachments</p>
            )}
          </div>

          {/* Comments */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground flex items-center gap-2 mb-3">
              <MessageSquare size={14} />
              COMMENTS ({comments.length})
            </h3>

            <div className="space-y-4 mb-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background text-xs font-bold shrink-0">
                    {(
                      comment.author?.userName?.[0] ||
                      comment.author?.name?.[0] ||
                      comment.user?.userName?.[0] ||
                      "?"
                    ).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">
                        {comment.author?.firstName && comment.author?.lastName
                          ? `${comment.author.firstName} ${comment.author.lastName}`
                          : comment.author?.userName ||
                            comment.author?.name ||
                            comment.user?.userName ||
                            "Unknown"}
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
                placeholder="Add a comment..."
                className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none text-sm"
                rows={3}
              />
              <div className="flex justify-end mt-2">
                <button
                  onClick={handleAddComment}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors text-sm"
                >
                  <Send size={14} />
                  Send
                </button>
              </div>
            </div>
          </div>

          {/* Delete Button */}
          <Protected requirePermission={canDeleteTask}>
            <div className="pt-4 border-t border-border">
              <button
                onClick={handleDelete}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-error/50 text-error rounded-lg hover:bg-error/10 transition-colors"
              >
                <Trash2 size={16} />
                Delete Task
              </button>
            </div>
          </Protected>
        </div>
      </div>
    </>
  );
};
