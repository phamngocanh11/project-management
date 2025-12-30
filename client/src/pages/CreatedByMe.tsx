"use client";

import type React from "react";
import { useState } from "react";
import { TaskListView } from "../components/Dashboard/TaskListView";
import { KanbanBoard } from "../components/Dashboard/KanbanBoard";
import { CalendarView } from "../components/Dashboard/CalendarView";
import { TaskDrawer, CreateTaskModal } from "../components/Task";
import type { Task } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useCreatedByMeTasks } from "../hooks/useTasks";
import { taskAPI } from "../api/tasks";
import {
  Plus,
  LayoutGrid,
  ListIcon,
  CalendarIcon,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  FileEdit,
} from "lucide-react";

type ViewType = "kanban" | "list" | "calendar";
type FilterType = "all" | "in-progress" | "overdue" | "completed";

export const CreatedByMePage: React.FC = () => {
  const { user } = useAuth();
  const { tasks: apiTasks, loading, error, refetch } = useCreatedByMeTasks();
  const [view, setView] = useState<ViewType>("list");
  const [filter, setFilter] = useState<FilterType>("all");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Use API tasks directly (already filtered by backend)
  const myCreatedTasks = apiTasks;

  const filteredTasks = myCreatedTasks.filter((task) => {
    if (filter === "in-progress") {
      return task.status === "in-progress";
    }
    if (filter === "overdue") {
      return (
        task.dueDate &&
        new Date(task.dueDate) < new Date() &&
        task.status !== "done"
      );
    }
    if (filter === "completed") {
      return task.status === "done";
    }
    return true;
  });

  const stats = {
    total: myCreatedTasks.length,
    inProgress: myCreatedTasks.filter((t) => t.status === "in-progress").length,
    overdue: myCreatedTasks.filter(
      (t) =>
        t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done"
    ).length,
    completed: myCreatedTasks.filter((t) => t.status === "done").length,
  };

  const handleStatusChange = async (
    taskId: string,
    newStatus: Task["status"]
  ) => {
    try {
      await taskAPI.update(taskId, { statusId: newStatus } as any);
      refetch();
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsDrawerOpen(true);
  };

  const handleTaskUpdate = async (taskId: string, updates: Partial<Task>) => {
    try {
      await taskAPI.update(taskId, updates as any);
      refetch();
    } catch (err) {
      console.error("Failed to update task:", err);
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      await taskAPI.delete(taskId);
      refetch();
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  const handleCreateTask = async (
    newTask: Omit<Task, "id" | "createdAt" | "comments">
  ) => {
    try {
      await taskAPI.create({
        name: newTask.title,
        description: newTask.description,
        projectId: newTask.projectId,
        priority: newTask.priority,
      });
      refetch();
    } catch (err) {
      console.error("Failed to create task:", err);
    }
  };

  return (
    <>
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center text-background shadow-lg">
              <FileEdit size={24} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Created By Me</h1>
              <p className="text-muted-foreground">
                Tasks you've created (you are the creator, not assignee)
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <button
            onClick={() => setFilter("all")}
            className={`p-4 rounded-xl border-2 transition-all text-left ${
              filter === "all"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">
                Total Created
              </span>
              <FileEdit size={20} className="text-primary" />
            </div>
            <p className="text-3xl font-bold">{stats.total}</p>
          </button>

          <button
            onClick={() => setFilter("in-progress")}
            className={`p-4 rounded-xl border-2 transition-all text-left ${
              filter === "in-progress"
                ? "border-accent bg-accent/5"
                : "border-border hover:border-accent/50"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">
                In Progress
              </span>
              <Clock size={20} className="text-accent" />
            </div>
            <p className="text-3xl font-bold">{stats.inProgress}</p>
          </button>

          <button
            onClick={() => setFilter("overdue")}
            className={`p-4 rounded-xl border-2 transition-all text-left ${
              filter === "overdue"
                ? "border-error bg-error/5"
                : "border-border hover:border-error/50"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">
                Overdue
              </span>
              <AlertCircle size={20} className="text-error" />
            </div>
            <p className="text-3xl font-bold">{stats.overdue}</p>
          </button>

          <button
            onClick={() => setFilter("completed")}
            className={`p-4 rounded-xl border-2 transition-all text-left ${
              filter === "completed"
                ? "border-success bg-success/5"
                : "border-border hover:border-success/50"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">
                Completed
              </span>
              <CheckCircle size={20} className="text-success" />
            </div>
            <p className="text-3xl font-bold">{stats.completed}</p>
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-surface border border-border rounded-lg p-1">
              <button
                onClick={() => setView("list")}
                className={`p-2 rounded transition-colors ${
                  view === "list"
                    ? "bg-primary text-background"
                    : "hover:bg-surface-light"
                }`}
                title="List view"
              >
                <ListIcon size={20} />
              </button>
              <button
                onClick={() => setView("kanban")}
                className={`p-2 rounded transition-colors ${
                  view === "kanban"
                    ? "bg-primary text-background"
                    : "hover:bg-surface-light"
                }`}
                title="Kanban view"
              >
                <LayoutGrid size={20} />
              </button>
              <button
                onClick={() => setView("calendar")}
                className={`p-2 rounded transition-colors ${
                  view === "calendar"
                    ? "bg-primary text-background"
                    : "hover:bg-surface-light"
                }`}
                title="Calendar view"
              >
                <CalendarIcon size={20} />
              </button>
            </div>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors shadow-lg hover:shadow-xl"
          >
            <Plus size={20} />
            New Task
          </button>
        </div>

        {/* Tasks Display */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
          {loading ? (
            <div className="text-center py-16">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading tasks...</p>
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <AlertCircle
                size={64}
                className="mx-auto text-error mb-4 opacity-50"
              />
              <h3 className="text-xl font-semibold mb-2 text-error">
                Error loading tasks
              </h3>
              <p className="text-muted-foreground mb-6">{error}</p>
              <button
                onClick={() => refetch()}
                className="px-6 py-3 bg-primary text-background rounded-lg font-medium hover:bg-primary/90 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="text-center py-16">
              <FileEdit
                size={64}
                className="mx-auto text-muted-foreground mb-4 opacity-50"
              />
              <h3 className="text-xl font-semibold mb-2">No tasks found</h3>
              <p className="text-muted-foreground mb-6">
                {filter === "all"
                  ? "You haven't created any tasks yet"
                  : `No ${filter.replace("-", " ")} tasks`}
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-6 py-3 bg-primary text-background rounded-lg font-medium hover:bg-primary/90 transition-colors"
              >
                Create Your First Task
              </button>
            </div>
          ) : (
            <>
              {view === "list" && (
                <TaskListView
                  tasks={filteredTasks}
                  onTaskClick={handleTaskClick}
                  onTaskDelete={handleTaskDelete}
                  onTaskUpdate={handleTaskUpdate}
                />
              )}
              {view === "kanban" && (
                <KanbanBoard
                  tasks={filteredTasks}
                  onStatusChange={handleStatusChange}
                  onTaskClick={handleTaskClick}
                  onTaskUpdate={handleTaskUpdate}
                />
              )}
              {view === "calendar" && (
                <CalendarView
                  tasks={filteredTasks}
                  onTaskClick={handleTaskClick}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Task Drawer */}
      <TaskDrawer
        task={selectedTask}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdate={handleTaskUpdate}
        onDelete={handleTaskDelete}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateTask}
        projectId="p1"
      />
    </>
  );
};
