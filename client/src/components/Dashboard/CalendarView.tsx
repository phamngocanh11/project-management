"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import type { Task } from "../../types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";

interface CalendarViewProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
  /** @deprecated Parent filters tasks; internal pills removed */
  showStatusAssigneeFilters?: boolean;
  sortMode?: "created_desc" | "due_asc" | "priority_desc";
  /** e.g. list / board / calendar toggles */
  leadingSlot?: React.ReactNode;
  /** e.g. filters + New Task */
  trailingSlot?: React.ReactNode;
}

const statusBar: Record<
  Task["status"],
  { bg: string; text: string; accent: string }
> = {
  todo: {
    bg: "bg-slate-100 dark:bg-slate-800/80",
    text: "text-slate-700 dark:text-slate-200",
    accent: "border-l-[3px] border-slate-400",
  },
  "in-progress": {
    bg: "bg-blue-50 dark:bg-blue-950/40",
    text: "text-blue-700 dark:text-blue-300",
    accent: "border-l-[3px] border-blue-500",
  },
  "in-review": {
    bg: "bg-amber-50 dark:bg-amber-950/40",
    text: "text-amber-800 dark:text-amber-200",
    accent: "border-l-[3px] border-amber-500",
  },
  done: {
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
    text: "text-emerald-800 dark:text-emerald-300",
    accent: "border-l-[3px] border-emerald-500",
  },
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  onTaskClick,
  showStatusAssigneeFilters = true,
  sortMode = "due_asc",
  leadingSlot,
  trailingSlot,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<Task["status"] | "all">(
    "all",
  );
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [groupMode, setGroupMode] = useState<"status" | "assignee">("status");
  const [showConflictsOnly, setShowConflictsOnly] = useState(false);

  useEffect(() => {
    if (!showStatusAssigneeFilters) {
      setStatusFilter("all");
      setAssigneeFilter("all");
      setExpandedDay(null);
    }
  }, [showStatusAssigneeFilters]);

  const getDaysInMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

  const getFirstDayOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  const toLocalMidnight = (value: string) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  };

  const getTaskRangeForCalendarDay = (task: Task) => {
    if (!task.dueDate) return null;
    const end = toLocalMidnight(task.dueDate);
    if (!end) return null;
    const start = task.startDate ? toLocalMidnight(task.startDate) : null;
    return { start: start ?? end, end };
  };

  const getTasksForDate = (day: number) => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const dayStart = new Date(year, month, day, 0, 0, 0, 0);
    const dayEndExclusive = new Date(year, month, day + 1, 0, 0, 0, 0);

    return tasks.filter((task) => {
      const range = getTaskRangeForCalendarDay(task);
      if (!range) return false;
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (assigneeFilter !== "all") {
        const taskAssigneeId = task.assignee?.id;
        if (assigneeFilter === "unassigned") {
          if (taskAssigneeId) return false;
        } else if (taskAssigneeId !== assigneeFilter) {
          return false;
        }
      }

      const { start, end } = range;
      const endExclusive = new Date(
        end.getFullYear(),
        end.getMonth(),
        end.getDate() + 1,
        0,
        0,
        0,
      );

      return start < dayEndExclusive && endExclusive > dayStart;
    });
  };

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDay = getFirstDayOfMonth(currentDate);
  const rawDays: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const padEnd = (7 - (rawDays.length % 7)) % 7;
  const days: (number | null)[] = [...rawDays, ...Array(padEnd).fill(null)];

  const monthTitle = currentDate.toLocaleString("default", {
    month: "long",
    year: "numeric",
  });

  const handlePrevMonth = () => {
    setExpandedDay(null);
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1),
    );
  };
  const handleNextMonth = () => {
    setExpandedDay(null);
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1),
    );
  };

  const handleToday = () => {
    setExpandedDay(null);
    setCurrentDate(new Date());
  };

  const assigneeOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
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
  }, [tasks]);

  const priorityRank: Record<Task["priority"], number> = {
    urgent: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  const now = new Date();
  const isToday = (day: number | null) =>
    day !== null &&
    currentDate.getFullYear() === now.getFullYear() &&
    currentDate.getMonth() === now.getMonth() &&
    day === now.getDate();

  const segBtn = (active: boolean) =>
    cn(
      "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
      active
        ? "bg-white text-slate-900 shadow-sm dark:bg-card dark:text-foreground"
        : "text-slate-600 hover:text-slate-900 dark:text-muted-foreground dark:hover:text-foreground",
    );

  return (
    <div className="w-full space-y-6">
      {/* Toolbar: một hàng trên desktop — trái (view + nav) | giữa (segmented) | phải (filters) */}
      <div className="flex flex-col gap-3 xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between xl:gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {leadingSlot}
          <button
            type="button"
            onClick={handleToday}
            className="shrink-0 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-border dark:bg-card dark:text-foreground dark:hover:bg-muted"
          >
            Today
          </button>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-muted-foreground dark:hover:bg-muted"
              aria-label="Previous month"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="min-w-40 text-center text-xl font-bold text-slate-900 tabular-nums dark:text-foreground">
              {monthTitle}
            </h2>
            <button
              type="button"
              onClick={handleNextMonth}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 dark:text-muted-foreground dark:hover:bg-muted"
              aria-label="Next month"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2 xl:w-auto xl:flex-1">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-muted">
            <button
              type="button"
              onClick={() => setGroupMode("status")}
              className={segBtn(groupMode === "status")}
              aria-pressed={groupMode === "status"}
            >
              By Status
            </button>
            <button
              type="button"
              onClick={() => setGroupMode("assignee")}
              className={segBtn(groupMode === "assignee")}
              aria-pressed={groupMode === "assignee"}
            >
              By Assignee
            </button>
            <button
              type="button"
              onClick={() => {
                setShowConflictsOnly((v) => !v);
                setExpandedDay(null);
              }}
              className={segBtn(showConflictsOnly)}
              aria-pressed={showConflictsOnly}
              title="Tasks with scheduling conflicts for the same assignee"
            >
              Conflicts: {showConflictsOnly ? "On" : "Off"}
            </button>
          </div>
        </div>

        <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-end gap-2 xl:justify-end">
          {showStatusAssigneeFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {(
                ["all", "todo", "in-progress", "in-review", "done"] as const
              ).map((s) => {
                const isActive = statusFilter === s;
                const label =
                  s === "all"
                    ? "All"
                    : s === "todo"
                      ? "To Do"
                      : s === "in-progress"
                        ? "In Progress"
                        : s === "in-review"
                          ? "In Review"
                          : "Done";
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setStatusFilter(s);
                      setExpandedDay(null);
                    }}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs transition-colors",
                      isActive
                        ? "border-slate-300 bg-white text-slate-900 shadow-sm dark:border-border dark:bg-card"
                        : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-muted dark:text-muted-foreground",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
              <select
                value={assigneeFilter}
                onChange={(e) => {
                  setAssigneeFilter(e.target.value);
                  setExpandedDay(null);
                }}
                aria-label="Filter by assignee"
                className="h-8 max-w-40 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-border dark:bg-card dark:text-foreground"
              >
                <option value="all">All assignees</option>
                <option value="unassigned">Unassigned</option>
                {assigneeOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {trailingSlot}
        </div>
      </div>

      {/* Chỉ lưới lịch (từ hàng thứ trở xuống) nằm trong card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-border dark:bg-card">
        {/* Weekday strip */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/50 dark:border-border dark:bg-muted/30">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div
              key={day}
              className="border-r border-slate-200 px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-500 last:border-r-0 dark:border-border dark:text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Day grid — no gap, hairline borders */}
        <div className="grid grid-cols-7">
          {days.map((day, index) => {
            const col = index % 7;
            const isLastCol = col === 6;
            return (
              <div
                key={index}
                className={cn(
                  "min-h-[112px] border-b border-slate-200 p-2 sm:min-h-[128px] sm:p-2.5",
                  !isLastCol && "border-r border-slate-200",
                  "dark:border-border",
                )}
              >
                {day !== null && (
                  <>
                    <div className="mb-1 flex justify-end sm:mb-1.5">
                      {isToday(day) ? (
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
                          {day}
                        </span>
                      ) : (
                        <span className="px-0.5 text-sm text-slate-500 dark:text-muted-foreground">
                          {day}
                        </span>
                      )}
                    </div>
                    {(() => {
                      const tasksForDay = getTasksForDate(day);
                      const byUserProject = new Map<string, number>();

                      const getInvolvedUserIds = (t: Task): string[] => {
                        const ids = new Set<string>();
                        if (t.assignee?.id) ids.add(t.assignee.id);
                        for (const c of t.coordinators || []) {
                          if (c.id) ids.add(c.id);
                        }
                        return Array.from(ids);
                      };

                      for (const t of tasksForDay) {
                        const projectKey = t.projectId || "";
                        for (const uid of getInvolvedUserIds(t)) {
                          const key = `${projectKey}:${uid}`;
                          byUserProject.set(
                            key,
                            (byUserProject.get(key) ?? 0) + 1,
                          );
                        }
                      }

                      const hasConflictForTask = (t: Task) => {
                        const projectKey = t.projectId || "";
                        return getInvolvedUserIds(t).some((uid) => {
                          const key = `${projectKey}:${uid}`;
                          return (byUserProject.get(key) ?? 0) > 1;
                        });
                      };

                      const tasksSorted = [...tasksForDay].sort((a, b) => {
                        const aCreatedMs = a.createdAt
                          ? new Date(a.createdAt).getTime()
                          : 0;
                        const bCreatedMs = b.createdAt
                          ? new Date(b.createdAt).getTime()
                          : 0;
                        const aDueMs = a.dueDate
                          ? new Date(a.dueDate).getTime()
                          : Number.POSITIVE_INFINITY;
                        const bDueMs = b.dueDate
                          ? new Date(b.dueDate).getTime()
                          : Number.POSITIVE_INFINITY;

                        if (sortMode === "created_desc") {
                          if (aCreatedMs !== bCreatedMs)
                            return bCreatedMs - aCreatedMs;
                          return aDueMs - bDueMs;
                        }

                        if (sortMode === "priority_desc") {
                          const aP = priorityRank[a.priority] ?? 0;
                          const bP = priorityRank[b.priority] ?? 0;
                          if (aP !== bP) return bP - aP;
                          if (aDueMs !== bDueMs) return aDueMs - bDueMs;
                          return bCreatedMs - aCreatedMs;
                        }

                        if (aDueMs !== bDueMs) return aDueMs - bDueMs;
                        const aP = priorityRank[a.priority] ?? 0;
                        const bP = priorityRank[b.priority] ?? 0;
                        if (aP !== bP) return bP - aP;
                        return bCreatedMs - aCreatedMs;
                      });

                      const visibleSource = showConflictsOnly
                        ? tasksSorted.filter((t) => hasConflictForTask(t))
                        : tasksSorted;

                      const maxVisible = 3;
                      const isExpanded = expandedDay === day;
                      const visibleTasks = isExpanded
                        ? visibleSource
                        : visibleSource.slice(0, maxVisible);

                      return (
                        <div className="space-y-0.5">
                          {visibleTasks.map((task) => {
                            const bar = statusBar[task.status];
                            const hasConflict = hasConflictForTask(task);
                            const aid = task.assignee?.id;
                            const assigneeLabel =
                              task.assignee?.firstName &&
                              task.assignee?.lastName
                                ? `${task.assignee.firstName} ${task.assignee.lastName}`
                                : task.assignee?.userName || aid;
                            return (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() => onTaskClick?.(task)}
                                className={cn(
                                  "mb-0.5 flex h-6 w-full min-w-0 items-center truncate rounded-sm border-solid px-2 text-left text-xs transition-colors",
                                  bar.bg,
                                  bar.text,
                                  bar.accent,
                                  hasConflict
                                    ? "ring-1 ring-red-200 dark:ring-red-900/50"
                                    : "",
                                  task.status === "todo" &&
                                    "hover:bg-slate-200/80 dark:hover:bg-slate-700/80",
                                  task.status === "in-progress" &&
                                    "hover:bg-blue-100 dark:hover:bg-blue-950/60",
                                  task.status === "in-review" &&
                                    "hover:bg-amber-100 dark:hover:bg-amber-950/50",
                                  task.status === "done" &&
                                    "hover:bg-emerald-100 dark:hover:bg-emerald-950/50",
                                )}
                                title={task.title}
                              >
                                <span className="min-w-0 truncate">
                                  {groupMode === "assignee" && task.assignee ? (
                                    <span className="font-medium">
                                      {assigneeLabel}:{" "}
                                    </span>
                                  ) : null}
                                  {task.title}
                                </span>
                              </button>
                            );
                          })}

                          {visibleSource.length > maxVisible && !isExpanded && (
                            <button
                              type="button"
                              onClick={() => setExpandedDay(day)}
                              className="w-full truncate py-0.5 text-left text-[11px] text-slate-500 hover:text-slate-800 dark:text-muted-foreground"
                            >
                              +{visibleSource.length - maxVisible} more
                            </button>
                          )}

                          {visibleSource.length > maxVisible && isExpanded && (
                            <button
                              type="button"
                              onClick={() => setExpandedDay(null)}
                              className="w-full py-0.5 text-left text-[11px] text-slate-500 hover:text-slate-800 dark:text-muted-foreground"
                            >
                              Show less
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
