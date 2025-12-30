"use client";

import React from "react";
import { useState } from "react";
import {
  Calendar,
  User as UserIcon,
  Flag,
  Users,
} from "lucide-react";
import type { Task, User } from "../../types";
import { UserSelector } from "./UserSelector";
import { TaskCoordinators } from "./TaskCoordinators";
import {
  Dialog,
  DialogContent,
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

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (task: Omit<Task, "id" | "createdAt" | "comments">) => void;
  projectId?: string;
  initialStatus?: Task["status"];
  initialData?: Partial<Task>;
}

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

  // Format date for HTML5 date input (yyyy-MM-dd)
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

  // Update form when initialData or initialStatus changes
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
    } else if (initialStatus) {
      setStatus(initialStatus);
    } else {
      // Reset form when opening for new task
      setTitle("");
      setDescription("");
      setStatus("todo");
      setPriority("medium");
      setStartDate("");
      setDueDate("");
      setAssignee(null);
      setCoordinators([]);
    }
  }, [initialData, initialStatus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      alert("Please enter a task title");
      return;
    }

    // Validate projectId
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
    };

    onCreate(newTask);

    // Reset form
    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("medium");
    setStartDate("");
    setDueDate("");
    setAssignee(null);
    setCoordinators([]);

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
    onClose();
  };

  const handleAddCoordinator = (userId: string) => {
    // This will be handled by TaskCoordinators component
    // We need to fetch user and add to coordinators
    const fetchAndAddCoordinator = async () => {
      try {
        const users = await authAPI.searchUsers("");
        const user = users.find((u) => u.id === userId);
        if (user) {
          setCoordinators((prev) => [...prev, user]);
        }
      } catch (err) {
        console.error("Failed to add coordinator:", err);
      }
    };
    fetchAndAddCoordinator();
  };

  const handleRemoveCoordinator = (userId: string) => {
    setCoordinators((prev) => prev.filter((c) => c.id !== userId));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-xl sm:text-2xl">
            {initialData ? "Edit Task" : "Create New Task"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
          {/* Title */}
          <div className="space-y-3">
            <Label htmlFor="task-title" className="mb-2">
              Task Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title..."
              autoFocus
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-3">
            <Label htmlFor="task-description" className="mb-2">
              Description
            </Label>
            <Textarea
              id="task-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description..."
              rows={4}
            />
          </div>

          {/* Status & Priority */}
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-3">
              <Label htmlFor="task-status" className="mb-2">
                Status
              </Label>
              <Select value={status} onValueChange={(value) => setStatus(value as Task["status"])}>
                <SelectTrigger id="task-status">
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

            <div className="space-y-3">
              <Label htmlFor="task-priority" className="flex items-center gap-2 mb-2">
                <Flag size={14} />
                Priority
              </Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as Task["priority"])}>
                <SelectTrigger id="task-priority">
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

          {/* Assignee */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2 mb-2">
              <UserIcon size={14} />
              Assignee
            </Label>
            <UserSelector
              selectedUser={assignee}
              onSelect={setAssignee}
              placeholder="Select assignee..."
              excludeUserIds={coordinators.map((c) => c.id)}
            />
          </div>

          {/* Coordinators */}
          <div className="space-y-3">
            <Label className="flex items-center gap-2 mb-2">
              <Users size={14} />
              Coordinators
            </Label>
            <TaskCoordinators
              coordinators={coordinators}
              onAdd={handleAddCoordinator}
              onRemove={handleRemoveCoordinator}
              canEdit={true}
            />
          </div>

          {/* Start Date & Due Date */}
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-3">
              <Label htmlFor="start-date" className="flex items-center gap-2 mb-2">
                <Calendar size={14} />
                Start Date
              </Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-3">
              <Label htmlFor="due-date" className="flex items-center gap-2 mb-2">
                <Calendar size={14} />
                Due Date
              </Label>
              <Input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 sm:gap-4 pt-6 mt-6 border-t border-border">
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
