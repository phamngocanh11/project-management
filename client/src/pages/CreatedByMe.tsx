"use client";

import type React from "react";
import { useMemo, useState, useRef, useEffect, useId } from "react";
import { useNavigate } from "react-router-dom";
import { TaskListView } from "../components/Dashboard/TaskListView";
import { KanbanBoard } from "../components/Dashboard/KanbanBoard";
import { CalendarView } from "../components/Dashboard/CalendarView";
import type { Task } from "../types";
import { useCreatedByMeTasks } from "../hooks/useTasks";
import { taskAPI } from "../api/tasks";
import { normalizeMongoId } from "../utils/idUtils";
import { Button } from "../components/ui/button";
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
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  FileEdit,
  X,
} from "lucide-react";
import { cn } from "../lib/utils";

type ViewType = "kanban" | "list" | "calendar";

/** Decorative micro-sparkline: thin stroke + gradient fill fading down */
const MiniSparkline: React.FC<{ seed: number }> = ({ seed }) => {
  const gradId = `spark-${useId().replace(/:/g, "")}`;
  const values = useMemo(() => {
    const n = 8;
    const base = Math.max(1, seed % 97);
    return Array.from({ length: n }, (_, i) => {
      const wobble = Math.sin(i * 0.9 + seed) * 0.15;
      return base * (0.55 + (i / (n - 1)) * 0.45 + wobble);
    });
  }, [seed]);

  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const bottomY = 28;
  const coords = values.map((v, i) => {
    const x = 2 + (i / (values.length - 1 || 1)) * 60;
    const y = 26 - ((v - min) / range) * 22;
    return { x, y };
  });
  const points = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaD =
    coords.length > 0
      ? `M ${coords[0].x} ${bottomY} ${coords.map((c) => `L ${c.x} ${c.y}`).join(" ")} L ${coords[coords.length - 1].x} ${bottomY} Z`
      : "";

  return (
    <svg
      viewBox="0 0 64 32"
      className="h-9 w-16 shrink-0 text-slate-300 dark:text-slate-600"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {areaD ? <path d={areaD} fill={`url(#${gradId})`} /> : null}
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};

export const CreatedByMePage: React.FC = () => {
  const navigate = useNavigate();
  const { tasks: apiTasks, loading, error, refetch } = useCreatedByMeTasks();
  const [view, setView] = useState<ViewType>("list");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPopoverRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(e.target as Node)
      ) {
        setFiltersOpen(false);
      }
    };
    if (filtersOpen) {
      document.addEventListener("mousedown", onDoc);
    }
    return () => document.removeEventListener("mousedown", onDoc);
  }, [filtersOpen]);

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

  const myCreatedTasks = apiTasks;

  const taskAssigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of myCreatedTasks) {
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
  }, [myCreatedTasks]);

  const taskTagOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of myCreatedTasks) {
      if (!Array.isArray(t.tags)) continue;
      for (const tag of t.tags) {
        if (typeof tag === "string" && tag.trim()) set.add(tag.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [myCreatedTasks]);

  const visibleTasks = useMemo(() => {
    const nowMs = Date.now();
    const dueSoonMs = nowMs + 7 * 24 * 60 * 60 * 1000;

    const priorityRank: Record<Task["priority"], number> = {
      urgent: 4,
      high: 3,
      medium: 2,
      low: 1,
    };

    const filtered = myCreatedTasks.filter((task) => {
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

      if (aDue !== bDue) return aDue - bDue;
      const aP = priorityRank[a.priority] ?? 0;
      const bP = priorityRank[b.priority] ?? 0;
      if (aP !== bP) return bP - aP;
      return bCreated - aCreated;
    });

    return sorted;
  }, [
    myCreatedTasks,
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
    total: myCreatedTasks.length,
    inProgress: myCreatedTasks.filter((t) => t.status === "in-progress").length,
    overdue: myCreatedTasks.filter(
      (t) =>
        t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done",
    ).length,
    completed: myCreatedTasks.filter((t) => t.status === "done").length,
  };

  const statCardClass = (active: boolean) =>
    cn(
      "bg-white dark:bg-card rounded-xl border border-slate-200 dark:border-border shadow-sm p-5 flex flex-col gap-2 text-left transition-all",
      active &&
        "ring-1 ring-slate-200 dark:ring-border bg-slate-50/90 dark:bg-muted/40",
    );

  const filterTriggerClass =
    "w-[148px] h-9 border border-slate-200 dark:border-border bg-white dark:bg-card hover:bg-slate-50 dark:hover:bg-muted/50 text-slate-700 dark:text-foreground text-sm rounded-md";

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

      refetch();
    } catch (err) {
      console.error("Failed to update status:", err);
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

  const completionPct =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <>
      <div className="p-6 w-full space-y-6">
        {view !== "calendar" && stats.total > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-muted-foreground">
              <span className="font-medium tracking-tight text-slate-600 dark:text-slate-300">
                Overall completion
              </span>
              <span className="tabular-nums text-slate-600 dark:text-slate-300">
                {stats.completed} / {stats.total} ({completionPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-muted">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 ease-out"
                style={{ width: `${completionPct}%` }}
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>
        )}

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
              className={statCardClass(!!isTotalPreset)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                    <span>Total Created</span>
                    <FileEdit size={16} className="text-slate-400 shrink-0" />
                  </div>
                  <div className="mt-1 flex items-end justify-between gap-2">
                    <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                      {stats.total}
                    </span>
                    <MiniSparkline seed={stats.total + 11} />
                  </div>
                </div>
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
              className={statCardClass(!!isInProgressPreset)}
            >
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                <span>In Progress</span>
                <Clock size={16} className="text-slate-400" />
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                  {stats.inProgress}
                </span>
                <MiniSparkline seed={stats.inProgress + 23} />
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
                statCardClass(!!isOverduePreset),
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
              <div className="flex items-end justify-between gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                  {stats.overdue}
                </span>
                <MiniSparkline seed={stats.overdue + 41} />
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
              className={statCardClass(!!isCompletedPreset)}
            >
              <div className="flex justify-between items-center text-sm font-medium text-slate-500 dark:text-muted-foreground">
                <span>Completed</span>
                <CheckCircle size={16} className="text-slate-400" />
              </div>
              <div className="flex items-end justify-between gap-2">
                <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-foreground">
                  {stats.completed}
                </span>
                <MiniSparkline seed={stats.completed + 57} />
              </div>
            </button>
          </div>
        )}

        {view !== "calendar" && (
          <div className="mb-4 flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex shrink-0 items-center gap-0.5 rounded-lg bg-slate-100/50 p-1 ring-1 ring-slate-200/60 dark:bg-muted/50 dark:ring-border">
              <button
                type="button"
                onClick={() => setView("list")}
                className={cn(
                  "relative z-10 rounded-md p-2 transition-all duration-200",
                  view === "list"
                    ? "bg-white text-foreground shadow-sm ring-1 ring-slate-200/80 dark:bg-card dark:ring-border"
                    : "text-slate-500 hover:text-foreground dark:text-muted-foreground",
                )}
                aria-label="List view"
              >
                <ListIcon size={18} />
              </button>
              <button
                type="button"
                onClick={() => setView("kanban")}
                className={cn(
                  "relative z-10 rounded-md p-2 transition-all duration-200",
                  view === "kanban"
                    ? "bg-white text-foreground shadow-sm ring-1 ring-slate-200/80 dark:bg-card dark:ring-border"
                    : "text-slate-500 hover:text-foreground dark:text-muted-foreground",
                )}
                aria-label="Board view"
              >
                <LayoutGrid size={18} />
              </button>
              <button
                type="button"
                onClick={() => setView("calendar")}
                className="relative z-10 rounded-md p-2 text-slate-500 transition-all duration-200 hover:text-foreground dark:text-muted-foreground"
                aria-label="Calendar view"
              >
                <CalendarIcon size={18} />
              </button>
            </div>

            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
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
                value={taskAssigneeFilter}
                onValueChange={(value) => setTaskAssigneeFilter(value)}
              >
                <SelectTrigger className={cn(filterTriggerClass, "w-40")}>
                  <SelectValue placeholder="Assignee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All assignees</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {taskAssigneeOptions.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="relative" ref={filterPopoverRef}>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
                  onClick={() => setFiltersOpen((o) => !o)}
                  aria-expanded={filtersOpen}
                >
                  <Filter size={16} className="mr-1.5" />
                  Filters
                </Button>
                {filtersOpen && (
                  <div className="absolute right-0 z-50 mt-1 w-[min(100vw-2rem,20rem)] rounded-lg border border-slate-200 bg-white p-4 shadow-lg dark:border-border dark:bg-card">
                    <p className="mb-3 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                      More filters
                    </p>
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-xs text-slate-500">
                          Priority
                        </label>
                        <Select
                          value={taskPriorityFilter}
                          onValueChange={(value) =>
                            setTaskPriorityFilter(
                              value as Task["priority"] | "all",
                            )
                          }
                        >
                          <SelectTrigger className="h-9 w-full border-slate-200 text-sm">
                            <SelectValue />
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
                      <div>
                        <label className="mb-1 block text-xs text-slate-500">
                          Tags
                        </label>
                        <Select
                          value={taskTagFilter}
                          onValueChange={(value) => setTaskTagFilter(value)}
                        >
                          <SelectTrigger
                            className="h-9 w-full border-slate-200 text-sm"
                            disabled={taskTagOptions.length === 0}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All tags</SelectItem>
                            {taskTagOptions.map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-500">
                          Due
                        </label>
                        <Select
                          value={taskDueFilter}
                          onValueChange={(value) =>
                            setTaskDueFilter(
                              value as "any" | "overdue" | "dueSoon",
                            )
                          }
                        >
                          <SelectTrigger className="h-9 w-full border-slate-200 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="any">Any due</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                            <SelectItem value="dueSoon">
                              Due soon (7d)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-500">
                          Sort
                        </label>
                        <Select
                          value={taskSortMode}
                          onValueChange={(value) =>
                            setTaskSortMode(
                              value as
                                | "created_desc"
                                | "due_asc"
                                | "priority_desc",
                            )
                          }
                        >
                          <SelectTrigger className="h-9 w-full border-slate-200 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="due_asc">
                              Due date (soonest)
                            </SelectItem>
                            <SelectItem value="priority_desc">
                              Priority (high first)
                            </SelectItem>
                            <SelectItem value="created_desc">
                              Newest created
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {hasAppliedTaskFilters && view !== "calendar" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              onClick={clearTaskFilters}
            >
              Clear filters
            </Button>

            {taskStatusFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTaskStatusFilter("all")}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-xs hover:bg-muted"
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
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-xs hover:bg-muted"
              >
                {taskPriorityFilter}
                <X size={12} />
              </button>
            )}

            {taskAssigneeFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTaskAssigneeFilter("all")}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-xs hover:bg-muted"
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
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-xs hover:bg-muted"
              >
                {taskTagFilter}
                <X size={12} />
              </button>
            )}

            {taskDueFilter !== "any" && (
              <button
                type="button"
                onClick={() => setTaskDueFilter("any")}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-xs hover:bg-muted"
              >
                {taskDueFilter === "overdue" ? "Overdue" : "Due soon (7d)"}
                <X size={12} />
              </button>
            )}

            {taskSortMode !== "due_asc" && (
              <button
                type="button"
                onClick={() => setTaskSortMode("due_asc")}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-xs hover:bg-muted"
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

        <div
          className={cn(
            view === "calendar"
              ? "overflow-visible border-0 bg-transparent p-0 shadow-none"
              : "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-border dark:bg-card",
            view !== "list" && view !== "calendar" && "p-4",
          )}
        >
          {loading ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="text-muted-foreground">Loading tasks...</p>
            </div>
          ) : error ? (
            <div className="px-4 py-16 text-center">
              <AlertCircle
                size={64}
                className="mx-auto mb-4 text-error opacity-50"
              />
              <h3 className="mb-2 text-xl font-semibold text-error">
                Error loading tasks
              </h3>
              <p className="mb-6 text-muted-foreground">{error}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Try Again
              </button>
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="px-4 py-16 text-center">
              <FileEdit
                size={64}
                className="mx-auto mb-4 text-muted-foreground opacity-50"
              />
              <h3 className="mb-2 text-xl font-semibold">No tasks found</h3>
              <p className="mb-6 text-muted-foreground">
                No tasks match the current filters.
              </p>
              <button
                type="button"
                onClick={() => navigate("/projects")}
                className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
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
                        onClick={() => setView("list")}
                        className="rounded-md p-2 text-slate-500 transition-all hover:text-foreground dark:text-muted-foreground"
                        aria-label="List view"
                      >
                        <ListIcon size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setView("kanban")}
                        className="rounded-md p-2 text-slate-500 transition-all hover:text-foreground dark:text-muted-foreground"
                        aria-label="Board view"
                      >
                        <LayoutGrid size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setView("calendar")}
                        className="rounded-md bg-white p-2 text-foreground shadow-sm transition-all dark:bg-card"
                        aria-label="Calendar view"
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
                        value={taskAssigneeFilter}
                        onValueChange={(value) => setTaskAssigneeFilter(value)}
                      >
                        <SelectTrigger
                          className={cn(filterTriggerClass, "w-40")}
                        >
                          <SelectValue placeholder="Assignee" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All assignees</SelectItem>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {taskAssigneeOptions.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="relative" ref={filterPopoverRef}>
                        <Button
                          type="button"
                          variant="outline"
                          className="h-9 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground"
                          onClick={() => setFiltersOpen((o) => !o)}
                          aria-expanded={filtersOpen}
                        >
                          <Filter size={16} className="mr-1.5" />
                          Filters
                        </Button>
                        {filtersOpen && (
                          <div className="absolute right-0 z-50 mt-1 w-[min(100vw-2rem,20rem)] rounded-lg border border-slate-200 bg-white p-4 shadow-lg dark:border-border dark:bg-card">
                            <p className="mb-3 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                              More filters
                            </p>
                            <div className="space-y-3">
                              <div>
                                <label className="mb-1 block text-xs text-slate-500">
                                  Priority
                                </label>
                                <Select
                                  value={taskPriorityFilter}
                                  onValueChange={(value) =>
                                    setTaskPriorityFilter(
                                      value as Task["priority"] | "all",
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-9 w-full border-slate-200 text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="all">
                                      All priority
                                    </SelectItem>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">
                                      Medium
                                    </SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                    <SelectItem value="urgent">
                                      Urgent
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-slate-500">
                                  Tags
                                </label>
                                <Select
                                  value={taskTagFilter}
                                  onValueChange={(value) =>
                                    setTaskTagFilter(value)
                                  }
                                >
                                  <SelectTrigger
                                    className="h-9 w-full border-slate-200 text-sm"
                                    disabled={taskTagOptions.length === 0}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="all">
                                      All tags
                                    </SelectItem>
                                    {taskTagOptions.map((t) => (
                                      <SelectItem key={t} value={t}>
                                        {t}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-slate-500">
                                  Due
                                </label>
                                <Select
                                  value={taskDueFilter}
                                  onValueChange={(value) =>
                                    setTaskDueFilter(
                                      value as "any" | "overdue" | "dueSoon",
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-9 w-full border-slate-200 text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="any">Any due</SelectItem>
                                    <SelectItem value="overdue">
                                      Overdue
                                    </SelectItem>
                                    <SelectItem value="dueSoon">
                                      Due soon (7d)
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <label className="mb-1 block text-xs text-slate-500">
                                  Sort
                                </label>
                                <Select
                                  value={taskSortMode}
                                  onValueChange={(value) =>
                                    setTaskSortMode(
                                      value as
                                        | "created_desc"
                                        | "due_asc"
                                        | "priority_desc",
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-9 w-full border-slate-200 text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="due_asc">
                                      Due date (soonest)
                                    </SelectItem>
                                    <SelectItem value="priority_desc">
                                      Priority (high first)
                                    </SelectItem>
                                    <SelectItem value="created_desc">
                                      Newest created
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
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
