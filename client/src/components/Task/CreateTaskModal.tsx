"use client";

import React from "react";
import { useState } from "react";
import {
  Calendar,
  User as UserIcon,
  Flag,
  Tag as TagIcon,
  Plus,
  X,
} from "lucide-react";
import type { Task, User } from "../../types";
import { UserSelector } from "./UserSelector";
import { TaskCoordinators } from "./TaskCoordinators";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { authAPI } from "../../api/auth";
import { cn } from "@/lib/utils";

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (task: Omit<Task, "id" | "createdAt" | "comments">) => void;
  projectId?: string;
  initialStatus?: Task["status"];
  initialData?: Partial<Task>;
}

const labelClass =
  "text-sm font-medium text-slate-700 dark:text-slate-300";

const inputFieldClass = cn(
  "border-slate-200 bg-white shadow-sm",
  "focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-0",
  "dark:border-slate-700 dark:bg-background"
);

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  projectId = "default",
  initialStatus,
  initialData,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Task["status"]>(initialStatus || "todo");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [assignee, setAssignee] = useState<User | null>(null);
  const [coordinators, setCoordinators] = useState<User[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  const formatDateForInput = (
    dateString: string | null | undefined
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

  React.useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setStatus(initialData.status || "todo");
      setPriority(initialData.priority || "medium");
      setStartDate(formatDateForInput(initialData.startDate));
      setDueDate(formatDateForInput(initialData.dueDate));
      setAssignee(initialData.assignee || null);
      setCoordinators(initialData.coordinators || []);
      setTags(initialData.tags || []);
      setNewTag("");
    } else if (initialStatus) {
      setStatus(initialStatus);
      setTags([]);
      setNewTag("");
    } else {
      setTitle("");
      setDescription("");
      setStatus("todo");
      setPriority("medium");
      setStartDate("");
      setDueDate("");
      setAssignee(null);
      setCoordinators([]);
      setTags([]);
      setNewTag("");
    }
  }, [initialData, initialStatus]);

  const handleAddTag = () => {
    const normalizedTag = newTag.trim();
    if (!normalizedTag) return;
    setTags((prev) =>
      prev.some((tag) => tag.toLowerCase() === normalizedTag.toLowerCase())
        ? prev
        : [...prev, normalizedTag]
    );
    setNewTag("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      alert("Please enter a task title");
      return;
    }

    if (!projectId || projectId === "default" || projectId === "p1") {
      alert("Invalid project. Please create tasks from within a project page.");
      return;
    }

    const newTask: Omit<Task, "id" | "createdAt" | "comments"> = {
      projectId,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      startDate: startDate || undefined,
      dueDate: dueDate || undefined,
      assignee: assignee || undefined,
      coordinators: coordinators.length > 0 ? coordinators : undefined,
      tags: tags.length > 0 ? tags : undefined,
    };

    onCreate(newTask);

    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("medium");
    setStartDate("");
    setDueDate("");
    setAssignee(null);
    setCoordinators([]);
    setTags([]);
    setNewTag("");

    onClose();
  };

  const handleCancel = () => {
    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("medium");
    setStartDate("");
    setDueDate("");
    setAssignee(null);
    setCoordinators([]);
    setTags([]);
    setNewTag("");
    onClose();
  };

  const handleAddCoordinator = async (userId: string, selectedUser?: User) => {
    if (selectedUser) {
      setCoordinators((prev) =>
        prev.some((coordinator) => coordinator.id === selectedUser.id)
          ? prev
          : [...prev, selectedUser]
      );
      return;
    }

    try {
      const users = await authAPI.searchUsers(userId);
      const user = users.find((u) => u.id === userId);
      if (user) {
        setCoordinators((prev) =>
          prev.some((coordinator) => coordinator.id === user.id)
            ? prev
            : [...prev, user]
        );
      }
    } catch (err) {
      console.error("Failed to add coordinator:", err);
    }
  };

  const handleRemoveCoordinator = (userId: string) => {
    setCoordinators((prev) => prev.filter((c) => c.id !== userId));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className={cn(
          "flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
        )}
      >
        <DialogHeader className="shrink-0 space-y-1.5 border-b px-6 pb-4 pt-6 pr-14 text-left">
          <DialogTitle className="text-xl sm:text-2xl">
            {initialData ? "Edit Task" : "Create New Task"}
          </DialogTitle>
          <DialogDescription>
            {initialData
              ? "Update task information, assignee, coordinators and schedule."
              : "Create a new task for this project with assignee, coordinators and due date."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
            <div className="space-y-2">
              <Label htmlFor="task-title" className={labelClass}>
                Task Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter task title..."
                autoFocus
                required
                className={inputFieldClass}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-description" className={labelClass}>
                Description
              </Label>
              <Textarea
                id="task-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a description..."
                rows={4}
                className={cn(inputFieldClass, "min-h-[100px]")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="task-status" className={labelClass}>
                  Status
                </Label>
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as Task["status"])}
                >
                  <SelectTrigger id="task-status" className={inputFieldClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="in-review">In Review</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="task-priority"
                  className={cn(labelClass, "flex items-center gap-2")}
                >
                  <Flag size={14} className="shrink-0 text-muted-foreground" />
                  Priority
                </Label>
                <Select
                  value={priority}
                  onValueChange={(value) =>
                    setPriority(value as Task["priority"])
                  }
                >
                  <SelectTrigger id="task-priority" className={inputFieldClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className={cn(labelClass, "flex items-center gap-2")}>
                <UserIcon size={14} className="shrink-0 text-muted-foreground" />
                Assignee
              </Label>
              <UserSelector
                selectedUser={assignee}
                onSelect={setAssignee}
                placeholder="Select assignee..."
                excludeUserIds={coordinators.map((c) => c.id)}
              />
            </div>

            <TaskCoordinators
              coordinators={coordinators}
              onAdd={handleAddCoordinator}
              onRemove={handleRemoveCoordinator}
              canEdit={true}
            />

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="start-date"
                  className={cn(labelClass, "flex items-center gap-2")}
                >
                  <Calendar size={14} className="shrink-0 text-muted-foreground" />
                  Start Date
                </Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={inputFieldClass}
                />
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor="due-date"
                  className={cn(labelClass, "flex items-center gap-2")}
                >
                  <Calendar size={14} className="shrink-0 text-muted-foreground" />
                  Due Date
                </Label>
                <Input
                  id="due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={inputFieldClass}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="task-tags"
                className={cn(labelClass, "flex items-center gap-2")}
              >
                <TagIcon size={14} className="shrink-0 text-muted-foreground" />
                Tags
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="task-tags"
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Enter a tag and press Enter"
                  className={inputFieldClass}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0 border-slate-200 bg-white shadow-sm"
                  onClick={handleAddTag}
                >
                  <Plus size={14} />
                  Add
                </Button>
              </div>
              <div className="flex min-h-6 flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="rounded p-0.5 text-slate-400 transition-colors hover:bg-blue-100 hover:text-red-600 dark:hover:bg-blue-900/50"
                      aria-label={`Remove tag ${tag}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3 border-t bg-background px-6 py-4">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit">
              {initialData ? "Update Task" : "Create Task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
