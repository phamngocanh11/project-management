"use client";

import type React from "react";
import { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { TaskListView } from "../components/Dashboard/TaskListView";
import { KanbanBoard } from "../components/Dashboard/KanbanBoard";
import { CalendarView } from "../components/Dashboard/CalendarView";
import type { Task } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useMyTasks } from "../hooks/useTasks";
import { taskAPI } from "../api/tasks";
import { normalizeMongoId } from "../utils/idUtils";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  LayoutGrid,
  ListIcon,
  CalendarIcon,
  CheckCircle,
  Clock,
  AlertCircle,
  User,
  X,
} from "lucide-react";

type ViewType = "kanban" | "list" | "calendar";

export const MyTasksPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { tasks: apiTasks, loading, error, refetch } = useMyTasks();
  const viewFromUrl = searchParams.get("view");
  const [view, setView] = useState<ViewType>(() =>
    viewFromUrl === "calendar" ||
    viewFromUrl === "kanban" ||
    viewFromUrl === "list"
      ? (viewFromUrl as ViewType)
      : "list",
  );

  const updateView = useCallback(
    (v: ViewType) => {
      setView(v);
      const next = new URLSearchParams(searchParams);
      if (v === "list") next.delete("view");
      else next.set("view", v);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    const v = searchParams.get("view");
    if (v === "calendar" || v === "kanban" || v === "list") {
      setView(v);
    }
  }, [searchParams]);

  const [taskStatusFilter, setTaskStatusFilter] = useState<
    Task["status"] | "all"
  >("all");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState<
    Task["priority"] | "all"
  >("all");
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState<string>("all");
  const [taskTagFilter, setTaskTagFilter] = useState<string>("all");
  const [taskDueFilter, setTaskDueFilter] = useState<
    "any" | "overdue" | "dueSoon"
  >("any");
  const [taskSortMode, setTaskSortMode] = useState<
    "created_desc" | "due_asc" | "priority_desc"
  >("due_asc");

  const hasAppliedTaskFilters =
    taskStatusFilter !== "all" ||
    taskPriorityFilter !== "all" ||
    taskAssigneeFilter !== "all" ||
    taskTagFilter !== "all" ||
    taskDueFilter !== "any" ||
    taskSortMode !== "due_asc";

  const clearTaskFilters = () => {
    setTaskStatusFilter("all");
    setTaskPriorityFilter("all");
    setTaskAssigneeFilter("all");
    setTaskTagFilter("all");
    setTaskDueFilter("any");
    setTaskSortMode("due_asc");
  };

  // Use API tasks directly (already filtered by backend)
  const myTasks = apiTasks;

  const taskAssigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of myTasks) {
      const assignee = t.assignee;
      const id = assignee?.id;
      if (!assignee || !id) continue;
      if (map.has(id)) continue;
      const label =
        assignee.firstName && assignee.lastName
          ? `${assignee.firstName} ${assignee.lastName}`
          : assignee.userName || id;
      map.set(id, label);
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [myTasks]);

  const taskTagOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of myTasks) {
      if (!Array.isArray(t.tags)) continue;
      for (const tag of t.tags) {
        if (typeof tag === "string" && tag.trim()) set.add(tag.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [myTasks]);

  const visibleTasks = useMemo(() => {
    const nowMs = Date.now();
    const dueSoonMs = nowMs + 7 * 24 * 60 * 60 * 1000;

    const priorityRank: Record<Task["priority"], number> = {
      urgent: 4,
      high: 3,
      medium: 2,
      low: 1,
    };

    const filtered = myTasks.filter((task) => {
      if (taskStatusFilter !== "all" && task.status !== taskStatusFilter)
        return false;
      if (taskPriorityFilter !== "all" && task.priority !== taskPriorityFilter)
        return false;

      if (taskAssigneeFilter !== "all") {
        if (taskAssigneeFilter === "unassigned") {
          if (task.assignee?.id) return false;
        } else if (task.assignee?.id !== taskAssigneeFilter) {
          return false;
        }
      }

      if (taskTagFilter !== "all") {
        if (!Array.isArray(task.tags) || !task.tags.includes(taskTagFilter))
          return false;
      }

      if (taskDueFilter === "overdue") {
        if (!task.dueDate) return false;
        const dueMs = new Date(task.dueDate).getTime();
        if (Number.isNaN(dueMs)) return false;
        if (dueMs >= nowMs) return false;
        if (task.status === "done") return false;
      }

      if (taskDueFilter === "dueSoon") {
        if (!task.dueDate) return false;
        const dueMs = new Date(task.dueDate).getTime();
        if (Number.isNaN(dueMs)) return false;
        if (dueMs < nowMs || dueMs > dueSoonMs) return false;
        if (task.status === "done") return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const aCreated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bCreated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      const aDue = a.dueDate
        ? new Date(a.dueDate).getTime()
        : Number.POSITIVE_INFINITY;
      const bDue = b.dueDate
        ? new Date(b.dueDate).getTime()
        : Number.POSITIVE_INFINITY;

      if (taskSortMode === "created_desc") {
        if (aCreated !== bCreated) return bCreated - aCreated;
        return aDue - bDue;
      }

      if (taskSortMode === "priority_desc") {
        const aP = priorityRank[a.priority] ?? 0;
        const bP = priorityRank[b.priority] ?? 0;
        if (aP !== bP) return bP - aP;
        if (aDue !== bDue) return aDue - bDue;
        return bCreated - aCreated;
      }

      // due_asc
      if (aDue !== bDue) return aDue - bDue;
      const aP = priorityRank[a.priority] ?? 0;
      const bP = priorityRank[b.priority] ?? 0;
      if (aP !== bP) return bP - aP;
      return bCreated - aCreated;
    });

    return sorted;
  }, [
    myTasks,
    taskStatusFilter,
    taskPriorityFilter,
    taskAssigneeFilter,
    taskTagFilter,
    taskDueFilter,
    taskSortMode,
  ]);

  const isTotalPreset =
    taskStatusFilter === "all" &&
    taskPriorityFilter === "all" &&
    taskAssigneeFilter === "all" &&
    taskTagFilter === "all" &&
    taskDueFilter === "any";

  const isInProgressPreset =
    taskStatusFilter === "in-progress" &&
    taskPriorityFilter === "all" &&
    taskAssigneeFilter === "all" &&
    taskTagFilter === "all" &&
    taskDueFilter === "any";

  const isOverduePreset =
    taskStatusFilter === "all" &&
    taskPriorityFilter === "all" &&
    taskAssigneeFilter === "all" &&
    taskTagFilter === "all" &&
    taskDueFilter === "overdue";

  const isCompletedPreset =
    taskStatusFilter === "done" &&
    taskPriorityFilter === "all" &&
    taskAssigneeFilter === "all" &&
    taskTagFilter === "all" &&
    taskDueFilter === "any";

  const stats = {
    total: myTasks.length,
    inProgress: myTasks.filter((t) => t.status === "in-progress").length,
    overdue: myTasks.filter(
      (t) =>
        t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done",
    ).length,
    completed: myTasks.filter((t) => t.status === "done").length,
  };

  const handleStatusChange = async (
    taskId: string,
    newStatus: Task["status"],
  ) => {
    try {
      const result = await taskAPI.update(taskId, {
        statusId: newStatus,
      } as any);

      // Log any warnings
      if (result.warnings && result.warnings.length > 0) {
        console.warn("Task update warnings:", result.warnings);
      }

      refetch(); // Refresh tasks from API
    } catch (err) {
      console.error("Failed to update status:", err);
      alert("Failed to update status");
    }
  };

  const handleTaskClick = (task: Task) => {
    const projectId = normalizeMongoId(task.projectId as unknown);
    if (!projectId) return;
    navigate(`/projects/${projectId}?taskId=${encodeURIComponent(task.id)}`);
  };

  const handleTaskUpdate = async (taskId: string, updates: Partial<Task>) => {
    try {
      const result = await taskAPI.update(taskId, updates as any);

      // Log any warnings
      if (result.warnings && result.warnings.length > 0) {
        console.warn("Task update warnings:", result.warnings);
      }

      refetch(); // Refresh tasks from API
    } catch (err) {
      console.error("Failed to update task:", err);
      alert("Failed to update task");
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      await taskAPI.delete(taskId);
      refetch(); // Refresh tasks from API
    } catch (err) {
      console.error("Failed to delete task:", err);
      alert("Failed to delete task");
    }
  };

  const statCardClass = (active: boolean) =>
    cn(
      "bg-white dark:bg-card rounded-xl border p-5 flex flex-col gap-2 text-left transition-all shadow-sm",
      active
        ? "border-slate-300 dark:border-primary/40 ring-1 ring-slate-200 dark:ring-border bg-slate-50/90 dark:bg-muted/40"
        : "border-slate-200 dark:border-border hover:border-slate-300 dark:hover:border-muted-foreground/25",
    );

  const filterTriggerClass =
    "w-[148px] h-9 border border-slate-200 dark:border-border bg-white dark:bg-card hover:bg-slate-50 dark:hover:bg-muted/50 text-slate-700 dark:text-foreground text-sm rounded-md";

  return (
    <>
      <div className="p-6 w-full space-y-6">
        {/* Summary cards — hidden in calendar for vertical space */}
        {view !== "calendar" && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                setTaskStatusFilter("all");
                setTaskPriorityFilter("all");
                setTaskAssigneeFilter("all");
                setTaskTagFilter("all");
                setTaskDueFilter("any");
              }}
              className={statCardClass(isTotalPreset)}
            >
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                <span>Total Tasks</span>
                <CheckCircle
                  size={16}
                  className="text-slate-400 dark:text-muted-foreground/80"
                />
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                {stats.total}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTaskStatusFilter("in-progress");
                setTaskPriorityFilter("all");
                setTaskAssigneeFilter("all");
                setTaskTagFilter("all");
                setTaskDueFilter("any");
              }}
              className={statCardClass(isInProgressPreset)}
            >
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                <span>In Progress</span>
                <Clock
                  size={16}
                  className="text-slate-400 dark:text-muted-foreground/80"
                />
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                {stats.inProgress}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTaskStatusFilter("all");
                setTaskPriorityFilter("all");
                setTaskAssigneeFilter("all");
                setTaskTagFilter("all");
                setTaskDueFilter("overdue");
              }}
              className={cn(
                statCardClass(isOverduePreset),
                "relative overflow-hidden",
              )}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-red-500"
                aria-hidden
              />
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                <span>Overdue</span>
                <AlertCircle size={16} className="text-red-500/90" />
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                {stats.overdue}
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTaskStatusFilter("done");
                setTaskPriorityFilter("all");
                setTaskAssigneeFilter("all");
                setTaskTagFilter("all");
                setTaskDueFilter("any");
              }}
              className={statCardClass(isCompletedPreset)}
            >
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                <span>Completed</span>
                <CheckCircle
                  size={16}
                  className="text-slate-400 dark:text-muted-foreground/80"
                />
              </div>
              <div className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                {stats.completed}
              </div>
            </button>
          </div>
        )}

        {/* Toolbar — hidden in calendar (chrome lives inside CalendarView) */}
        {view !== "calendar" && (
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex w-fit shrink-0 items-center gap-0.5 rounded-lg bg-slate-100/50 p-1 ring-1 ring-slate-200/60 dark:bg-muted/50 dark:ring-border">
              <button
                type="button"
                onClick={() => updateView("list")}
                className={cn(
                  "relative z-10 rounded-md p-2 transition-all duration-200",
                  view === "list"
                    ? "bg-white text-foreground shadow-sm ring-1 ring-slate-200/80 dark:bg-card dark:ring-border"
                    : "text-slate-500 hover:text-foreground dark:text-muted-foreground",
                )}
                aria-label="List view"
                title="List"
              >
                <ListIcon size={18} />
              </button>
              <button
                type="button"
                onClick={() => updateView("kanban")}
                className={cn(
                  "relative z-10 rounded-md p-2 transition-all duration-200",
                  view === "kanban"
                    ? "bg-white text-foreground shadow-sm ring-1 ring-slate-200/80 dark:bg-card dark:ring-border"
                    : "text-slate-500 hover:text-foreground dark:text-muted-foreground",
                )}
                aria-label="Board view"
                title="Board"
              >
                <LayoutGrid size={18} />
              </button>
              <button
                type="button"
                onClick={() => updateView("calendar")}
                className="relative z-10 rounded-md p-2 text-slate-500 transition-all duration-200 hover:text-foreground dark:text-muted-foreground"
                aria-label="Calendar view"
                title="Calendar"
              >
                <CalendarIcon size={18} />
              </button>
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2 sm:justify-end">
              <Select
                value={taskStatusFilter}
                onValueChange={(value) =>
                  setTaskStatusFilter(value as Task["status"] | "all")
                }
              >
                <SelectTrigger className={filterTriggerClass}>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All status</SelectItem>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="in-review">In Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={taskPriorityFilter}
                onValueChange={(value) =>
                  setTaskPriorityFilter(value as Task["priority"] | "all")
                }
              >
                <SelectTrigger className={filterTriggerClass}>
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All priority</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {hasAppliedTaskFilters && view !== "calendar" && (
          <div className="flex items-center gap-2 flex-wrap mb-6">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearTaskFilters}
              className="h-8"
            >
              Clear filters
            </Button>

            {taskStatusFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTaskStatusFilter("all")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border bg-surface text-xs hover:bg-muted"
              >
                {taskStatusFilter === "todo"
                  ? "To Do"
                  : taskStatusFilter === "in-progress"
                    ? "In Progress"
                    : taskStatusFilter === "in-review"
                      ? "In Review"
                      : taskStatusFilter === "done"
                        ? "Done"
                        : taskStatusFilter}
                <X size={12} />
              </button>
            )}

            {taskPriorityFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTaskPriorityFilter("all")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border bg-surface text-xs hover:bg-muted"
              >
                {taskPriorityFilter === "low"
                  ? "Low"
                  : taskPriorityFilter === "medium"
                    ? "Medium"
                    : taskPriorityFilter === "high"
                      ? "High"
                      : taskPriorityFilter === "urgent"
                        ? "Urgent"
                        : taskPriorityFilter}
                <X size={12} />
              </button>
            )}

            {taskAssigneeFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTaskAssigneeFilter("all")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border bg-surface text-xs hover:bg-muted"
              >
                {taskAssigneeFilter === "unassigned"
                  ? "Unassigned"
                  : taskAssigneeOptions.find((a) => a.id === taskAssigneeFilter)
                      ?.label || "Assignee"}
                <X size={12} />
              </button>
            )}

            {taskTagFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTaskTagFilter("all")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border bg-surface text-xs hover:bg-muted"
              >
                {taskTagFilter}
                <X size={12} />
              </button>
            )}

            {taskDueFilter !== "any" && (
              <button
                type="button"
                onClick={() => setTaskDueFilter("any")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border bg-surface text-xs hover:bg-muted"
              >
                {taskDueFilter === "overdue" ? "Overdue" : "Due soon (7d)"}
                <X size={12} />
              </button>
            )}

            {taskSortMode !== "due_asc" && (
              <button
                type="button"
                onClick={() => setTaskSortMode("due_asc")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-border bg-surface text-xs hover:bg-muted"
              >
                {taskSortMode === "created_desc"
                  ? "Newest created"
                  : taskSortMode === "priority_desc"
                    ? "Priority (high first)"
                    : taskSortMode}
                <X size={12} />
              </button>
            )}
          </div>
        )}

        {/* Task content — calendar không bọc card ngoài (toolbar + grid tách trong CalendarView) */}
        <div
          className={cn(
            view === "calendar"
              ? "overflow-visible border-0 bg-transparent p-0 shadow-none"
              : "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-border dark:bg-card",
            view !== "list" && view !== "calendar" && "p-4",
          )}
        >
          {loading ? (
            <div className="text-center py-16">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading tasks...</p>
            </div>
          ) : error ? (
            <div className="text-center py-16 px-4">
              <AlertCircle
                size={64}
                className="mx-auto text-error mb-4 opacity-50"
              />
              <h3 className="text-xl font-semibold mb-2 text-error">
                Error loading tasks
              </h3>
              <p className="text-muted-foreground mb-6">{error}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                Try Again
              </button>
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="text-center py-16 px-4">
              <User
                size={64}
                className="mx-auto text-muted-foreground mb-4 opacity-50"
              />
              <h3 className="text-xl font-semibold mb-2">No tasks found</h3>
              <p className="text-muted-foreground mb-6">
                No tasks match the current filters.
              </p>
              <button
                type="button"
                onClick={() => navigate("/projects")}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                Go to Projects
              </button>
            </div>
          ) : (
            <>
              {view === "list" && (
                <TaskListView
                  tasks={visibleTasks}
                  onTaskClick={handleTaskClick}
                  onTaskDelete={handleTaskDelete}
                  onTaskUpdate={handleTaskUpdate}
                />
              )}
              {view === "kanban" && (
                <KanbanBoard
                  tasks={visibleTasks}
                  onStatusChange={handleStatusChange}
                  onTaskClick={handleTaskClick}
                  onTaskUpdate={handleTaskUpdate}
                />
              )}
              {view === "calendar" && (
                <CalendarView
                  tasks={visibleTasks}
                  onTaskClick={handleTaskClick}
                  showStatusAssigneeFilters={false}
                  sortMode={taskSortMode}
                  leadingSlot={
                    <div className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-muted">
                      <button
                        type="button"
                        onClick={() => updateView("list")}
                        className="rounded-md p-2 text-slate-500 transition-all hover:text-foreground dark:text-muted-foreground"
                        aria-label="List view"
                        title="List"
                      >
                        <ListIcon size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateView("kanban")}
                        className="rounded-md p-2 text-slate-500 transition-all hover:text-foreground dark:text-muted-foreground"
                        aria-label="Board view"
                        title="Board"
                      >
                        <LayoutGrid size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateView("calendar")}
                        className="rounded-md bg-white p-2 text-foreground shadow-sm transition-all dark:bg-card"
                        aria-label="Calendar view"
                        title="Calendar"
                      >
                        <CalendarIcon size={18} />
                      </button>
                    </div>
                  }
                  trailingSlot={
                    <>
                      <Select
                        value={taskStatusFilter}
                        onValueChange={(value) =>
                          setTaskStatusFilter(value as Task["status"] | "all")
                        }
                      >
                        <SelectTrigger className={filterTriggerClass}>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All status</SelectItem>
                          <SelectItem value="todo">To Do</SelectItem>
                          <SelectItem value="in-progress">
                            In Progress
                          </SelectItem>
                          <SelectItem value="in-review">In Review</SelectItem>
                          <SelectItem value="done">Done</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={taskPriorityFilter}
                        onValueChange={(value) =>
                          setTaskPriorityFilter(
                            value as Task["priority"] | "all",
                          )
                        }
                      >
                        <SelectTrigger className={filterTriggerClass}>
                          <SelectValue placeholder="Priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All priority</SelectItem>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </>
                  }
                />
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};
