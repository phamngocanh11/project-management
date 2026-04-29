import type React from "react";
import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ActivityFeed } from "../components/Dashboard/ActivityFeed";
import {
  AdvancedFilters,
  type FilterConfig,
} from "../components/Search/AdvancedFilters";
import type { Task, Project, User } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useMyTasks } from "../hooks/useTasks";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useActivities } from "../hooks/useActivities";
import { projectAPI } from "../api/workspaces";
import { taskAPI } from "../api/tasks";
import { normalizeMongoId } from "../utils/idUtils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Button } from "../components/ui/button";
import {
  Plus,
  Filter,
  CheckCircle,
  FolderKanban,
  Eye,
  ArrowRight,
  FolderPlus,
  UserPlus,
  CalendarClock,
  MoreHorizontal,
  Settings,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { cn } from "../lib/utils";

const UserAvatar: React.FC<{ user: User; size?: number }> = ({
  user,
  size = 40,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const dimensionClass =
    size <= 32 ? "w-8 h-8" : size <= 44 ? "w-10 h-10" : "w-12 h-12";
  const initials =
    (user.firstName?.[0] && user.lastName?.[0]
      ? `${user.firstName[0]}${user.lastName[0]}`
      : user.userName?.[0]?.toUpperCase()) || "?";

  return (
    <div
      className={`relative flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold ${dimensionClass}`}
    >
      {initials}
      {user.avatarUrl && !imageFailed && (
        <img
          src={user.avatarUrl}
          alt={user.userName}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full rounded-full object-cover"
          onError={() => setImageFailed(true)}
        />
      )}
    </div>
  );
};

function projectOverdueAndInProgress(projectTasks: Task[]): {
  overdue: number;
  inProgress: number;
} {
  const now = Date.now();
  let overdue = 0;
  let inProgress = 0;
  for (const t of projectTasks) {
    if (t.status === "in-progress") inProgress++;
    if (t.status === "done" || !t.dueDate) continue;
    const due = new Date(t.dueDate).getTime();
    if (!Number.isNaN(due) && due < now) overdue++;
  }
  return { overdue, inProgress };
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterConfig>({});
  const [assignedSortMode, setAssignedSortMode] = useState<
    "nearest_due" | "newest"
  >("nearest_due");
  const [activityShowAll, setActivityShowAll] = useState(false);
  const [projectMenuId, setProjectMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activityFetchLimit = activityShowAll ? 24 : 8;
  const { tasks, loading: tasksLoading } = useMyTasks();
  const { workspaces, loading: workspacesLoading } = useWorkspaces();
  const { activities, loading: activitiesLoading } =
    useActivities(activityFetchLimit);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProjectMenuId(null);
      }
    };
    document.addEventListener("click", onDoc);
    return () => document.removeEventListener("click", onDoc);
  }, []);

  useEffect(() => {
    const fetchAllProjects = async () => {
      if (workspaces.length === 0) {
        setProjectsLoading(false);
        return;
      }
      try {
        setProjectsLoading(true);
        const allProjects: Project[] = [];
        for (const workspace of workspaces) {
          try {
            const workspaceProjects = await projectAPI.getByWorkspace(
              workspace.id,
            );
            allProjects.push(...workspaceProjects);
          } catch (err) {
            console.error(
              `Failed to fetch projects for workspace ${workspace.id}:`,
              err,
            );
          }
        }
        setProjects(allProjects);
      } catch (err) {
        console.error("Failed to fetch projects:", err);
      } finally {
        setProjectsLoading(false);
      }
    };
    if (!workspacesLoading) fetchAllProjects();
  }, [workspaces, workspacesLoading]);

  const myTasks = tasks.filter((task) => task.assignee?.id === user?.id);

  const filteredTasks = myTasks.filter((task) => {
    if (
      filters.status &&
      filters.status.length > 0 &&
      !filters.status.includes(task.status)
    ) {
      return false;
    }
    if (
      filters.priority &&
      filters.priority.length > 0 &&
      task.priority &&
      !filters.priority.includes(task.priority)
    ) {
      return false;
    }
    if (filters.dueDate) {
      if (
        filters.dueDate.from &&
        task.dueDate &&
        new Date(task.dueDate) < new Date(filters.dueDate.from)
      ) {
        return false;
      }
      if (
        filters.dueDate.to &&
        task.dueDate &&
        new Date(task.dueDate) > new Date(filters.dueDate.to)
      ) {
        return false;
      }
    }
    return true;
  });

  const projectById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of projects) map.set(p.id, p);
    return map;
  }, [projects]);

  const collaboratorsStats = useMemo(() => {
    const map = new Map<string, { user: User; count: number }>();
    if (!user?.id) return map;
    const currentUserId = user.id;
    for (const task of myTasks) {
      const participants: User[] = [];
      if (task.assignee) participants.push(task.assignee);
      if (Array.isArray(task.coordinators))
        participants.push(...task.coordinators);
      const seenInTask = new Set<string>();
      for (const participant of participants) {
        if (!participant?.id) continue;
        if (participant.id === currentUserId) continue;
        if (seenInTask.has(participant.id)) continue;
        seenInTask.add(participant.id);
        const prev = map.get(participant.id);
        if (prev) prev.count += 1;
        else map.set(participant.id, { user: participant, count: 1 });
      }
    }
    return map;
  }, [myTasks, user?.id]);

  /** Top collaborators by shared-task frequency (show more rows to balance column height) */
  const topPeopleCompact = useMemo(() => {
    const arr = Array.from(collaboratorsStats.values());
    arr.sort((a, b) => b.count - a.count);
    return arr.slice(0, 7).map((x) => x.user);
  }, [collaboratorsStats]);

  const peopleTotalApprox = collaboratorsStats.size;

  /** Member directory is on workspace detail → Members (not the workspace list page) */
  const workspaceMembersHref = useMemo(() => {
    const w = workspaces[0];
    if (!w) return "/workspaces";
    const id = normalizeMongoId(w.id) ?? w.id;
    return `/workspaces/${id}?tab=members`;
  }, [workspaces]);

  const assignedTasksSorted = useMemo(() => {
    const list = [...filteredTasks];
    const dueTimeOf = (t: Task): number => {
      if (!t.dueDate) return Number.POSITIVE_INFINITY;
      const ms = new Date(t.dueDate).getTime();
      return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
    };
    if (assignedSortMode === "newest") {
      list.sort((a, b) => {
        const aMs = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bMs = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bMs - aMs;
      });
      return list;
    }
    list.sort((a, b) => dueTimeOf(a) - dueTimeOf(b));
    return list;
  }, [filteredTasks, assignedSortMode]);

  /** Full list scrolls inside fixed-height panel */

  const tasksByPriority = useMemo(() => {
    const m = { urgent: 0, high: 0, medium: 0, low: 0 };
    for (const t of myTasks) {
      if (t.priority && t.priority in m) {
        m[t.priority as keyof typeof m] += 1;
      }
    }
    const rows = [
      { label: "Urgent" as const, value: m.urgent, color: "bg-red-500" },
      { label: "High" as const, value: m.high, color: "bg-orange-500" },
      { label: "Medium" as const, value: m.medium, color: "bg-sky-500" },
      { label: "Low" as const, value: m.low, color: "bg-emerald-500" },
    ];
    const total = rows.reduce((s, r) => s + r.value, 0) || 1;
    return { rows, total };
  }, [myTasks]);

  const formatDueText = (task: Task) => {
    if (!task.dueDate) return "No due date";
    const dueMs = new Date(task.dueDate).getTime();
    if (Number.isNaN(dueMs)) return "No due date";
    const nowMs = Date.now();
    const diffMs = dueMs - nowMs;
    if (task.status === "done") return "Completed";
    if (diffMs < 0) {
      const days = Math.ceil(Math.abs(diffMs) / (24 * 60 * 60 * 1000));
      return `Overdue ${days}d`;
    }
    const minutes = Math.round(diffMs / (60 * 1000));
    if (minutes < 60) return `Due in ${minutes}m`;
    const hours = Math.round(diffMs / (60 * 60 * 1000));
    if (hours < 24) return `Due in ${hours}h`;
    const days = Math.round(diffMs / (24 * 60 * 60 * 1000));
    return `Due in ${days}d`;
  };

  const priorityBadgeStyles: Record<Task["priority"], string> = {
    low: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    medium: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
    high: "bg-orange-500/10 text-orange-800 dark:text-orange-300",
    urgent: "bg-red-500/15 text-red-800 dark:text-red-400",
  };

  const statusDotStyles: Record<Task["status"], string> = {
    todo: "bg-muted-foreground/40",
    "in-progress": "bg-primary/70",
    "in-review": "bg-violet-500/80",
    done: "bg-emerald-500/80",
  };

  const handleApplyFilters = (newFilters: FilterConfig) => {
    setFilters(newFilters);
  };

  const handleTaskClick = (task: Task) => {
    const projectId = normalizeMongoId(task.projectId as unknown);
    if (!projectId) return;
    navigate(`/projects/${projectId}?taskId=${encodeURIComponent(task.id)}`);
  };

  const defaultProjectId = projects[0]?.id ?? "";

  return (
    <>
      <div className="p-4 sm:p-6 md:p-8 pb-12">
        <div className="max-w-[1600px] mx-auto space-y-6">
          {/* Quick actions — compact (~20% shorter) */}
          <section className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
            {[
              {
                title: "Create Project",
                desc: "Start a new initiative",
                icon: FolderPlus,
                color: "text-violet-600 dark:text-violet-400",
                bg: "bg-violet-500/10",
                onClick: () =>
                  workspaces.length === 0
                    ? navigate("/workspaces")
                    : navigate("/projects"),
              },
              {
                title: "Invite to team",
                desc: "Share a workspace",
                icon: UserPlus,
                color: "text-emerald-600 dark:text-emerald-400",
                bg: "bg-emerald-500/10",
                onClick: () => navigate("/workspaces"),
              },
              {
                title: "Schedule meeting",
                desc: "Plan in calendar",
                icon: CalendarClock,
                color: "text-amber-600 dark:text-amber-400",
                bg: "bg-amber-500/10",
                onClick: () => navigate("/my-tasks?view=calendar"),
              },
            ].map((a) => (
              <button
                key={a.title}
                type="button"
                onClick={a.onClick}
                className="flex flex-row items-center gap-2.5 rounded-xl border border-slate-200 bg-card p-2.5 text-left shadow-sm transition-all hover:border-primary/25 hover:shadow-md dark:border-border sm:gap-3 sm:p-3"
              >
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    a.bg,
                  )}
                >
                  <a.icon className={cn("h-[18px] w-[18px]", a.color)} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight text-foreground">
                    {a.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                    {a.desc}
                  </p>
                </div>
              </button>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 lg:items-stretch">
            {/* Row 1 col 1: Assigned tasks — fixed height + inner scroll */}
            <section className="flex h-[500px] min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-card shadow-sm dark:border-border lg:col-span-3">
              <div className="flex shrink-0 flex-col gap-3 border-b border-slate-200/80 bg-muted/20 px-5 py-4 dark:border-border/80 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle className="h-5 w-5 shrink-0 text-primary" />
                  <button
                    type="button"
                    onClick={() => navigate("/my-tasks")}
                    className="min-w-0 truncate rounded-md text-left text-base font-semibold hover:text-primary"
                  >
                    Assigned tasks
                  </button>
                  {Object.keys(filters).length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      ({filteredTasks.length})
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9"
                    onClick={() => setIsFilterOpen(true)}
                  >
                    <Filter className="h-4 w-4 mr-1.5" />
                    Filters
                    {Object.keys(filters).length > 0 && (
                      <span className="ml-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">
                        {Object.keys(filters).length}
                      </span>
                    )}
                  </Button>
                  <Select
                    value={assignedSortMode}
                    onValueChange={(value) =>
                      setAssignedSortMode(value as "nearest_due" | "newest")
                    }
                  >
                    <SelectTrigger className="h-9 w-[200px] rounded-xl border-border bg-background">
                      <SelectValue placeholder="Sort" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nearest_due">
                        Nearest due date
                      </SelectItem>
                      <SelectItem value="newest">Newest created</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-0">
                {tasksLoading ? (
                  <div className="flex justify-center py-16">
                    <div className="h-9 w-9 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : assignedTasksSorted.length === 0 ? (
                  <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                    No assigned tasks match your filters.
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-border/80">
                    {assignedTasksSorted.map((task) => {
                      const projectName =
                        projectById.get(task.projectId)?.name ?? "Project";
                      return (
                        <li
                          key={task.id}
                          className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/30"
                        >
                          <span
                            className={cn(
                              "inline-block h-2 w-2 shrink-0 rounded-full",
                              statusDotStyles[task.status],
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-foreground truncate">
                              {task.title}
                            </p>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {projectName}
                            </p>
                          </div>
                          <span className="hidden sm:block text-xs tabular-nums text-muted-foreground shrink-0 w-[100px] text-right">
                            {formatDueText(task)}
                          </span>
                          <span
                            className={cn(
                              "hidden shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize md:inline-flex",
                              priorityBadgeStyles[task.priority],
                            )}
                          >
                            {task.priority}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleTaskClick(task)}
                            className="shrink-0 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background hover:bg-muted transition-colors"
                            aria-label={`View ${task.title}`}
                          >
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              {filteredTasks.length > 0 && (
                <div className="shrink-0 border-t border-slate-200/80 bg-muted/10 px-5 py-3 dark:border-border/80">
                  <button
                    type="button"
                    onClick={() => navigate("/my-tasks")}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    View all {filteredTasks.length} tasks
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </section>

            {/* Row 1 right — Projects: same fixed height + inner scroll */}
            <section
              ref={menuRef}
              className="relative flex h-[500px] min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-card shadow-sm dark:border-border lg:col-span-2"
            >
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 sm:px-5 dark:border-border/80">
                <h2 className="text-base font-semibold">Projects</h2>
                <button
                  type="button"
                  onClick={() => navigate("/projects")}
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                >
                  View all
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
                {projectsLoading ? (
                  <div className="flex h-full min-h-[200px] items-center justify-center py-10">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : projects.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No projects yet — create one from quick actions.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-border/70">
                    {projects.map((project) => {
                      const projectTasks = tasks.filter(
                        (t) => t.projectId === project.id,
                      );
                      const { overdue, inProgress } =
                        projectOverdueAndInProgress(projectTasks);
                      return (
                        <li
                          key={project.id}
                          className="relative flex items-start gap-2 py-2.5 first:pt-0 last:pb-0"
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${project.id}`)}
                            className="flex min-w-0 flex-1 items-start gap-2 rounded-lg text-left transition-colors hover:bg-muted/40"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <FolderKanban className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <p className="truncate text-sm font-semibold leading-tight">
                                {project.name}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                {overdue > 0 && (
                                  <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:bg-red-500/12 dark:text-red-300">
                                    Overdue {overdue}
                                  </span>
                                )}
                                {inProgress > 0 && (
                                  <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/12 dark:text-amber-200">
                                    In progress {inProgress}
                                  </span>
                                )}
                                <span className="text-[10px] tabular-nums text-muted-foreground">
                                  {projectTasks.length} tasks
                                </span>
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            className="mt-0.5 shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Project menu"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProjectMenuId((id) =>
                                id === project.id ? null : project.id,
                              );
                            }}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                          {projectMenuId === project.id && (
                            <div className="absolute right-2 top-10 z-10 min-w-[140px] rounded-lg border border-border bg-popover py-1 text-sm shadow-lg">
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                                onClick={() => {
                                  navigate(`/projects/${project.id}`);
                                  setProjectMenuId(null);
                                }}
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Open
                              </button>
                              <button
                                type="button"
                                className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted"
                                onClick={() => {
                                  navigate(`/projects/${project.id}`);
                                  setProjectMenuId(null);
                                }}
                              >
                                <Settings className="h-3.5 w-3.5" />
                                Settings
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>

            {/* Row 2 left — Recent activity: capped height + scroll */}
            <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-card shadow-sm dark:border-border lg:col-span-3 lg:h-full">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-border/80">
                <h2 className="text-base font-semibold">Recent activity</h2>
                {!activityShowAll && (
                  <button
                    type="button"
                    onClick={() => setActivityShowAll(true)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    View all
                  </button>
                )}
              </div>
              <div className="max-h-[600px] min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                {activitiesLoading ? (
                  <div className="flex justify-center py-8">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  </div>
                ) : (
                  <ActivityFeed
                    activities={activities}
                    compact
                    maxItems={activityShowAll ? undefined : 6}
                  />
                )}
              </div>
            </section>

            {/* Row 2 right — People + priority: fill row, space-between for bottom alignment */}
            <div className="flex h-full min-h-0 min-w-0 flex-col justify-between gap-6 lg:col-span-2">
              <section className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm dark:border-border sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold">People</h2>
                    <p className="text-[11px] text-muted-foreground">
                      Top collaborators
                      {peopleTotalApprox > 7
                        ? ` · ${peopleTotalApprox} total`
                        : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-0.5 px-2 text-xs"
                      onClick={() => navigate("/people")}
                    >
                      View all
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      className="h-8 w-8 shrink-0 rounded-lg"
                      aria-label="Invite people"
                      onClick={() => navigate(workspaceMembersHref)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {topPeopleCompact.length === 0 ? (
                  <p className="py-5 text-center text-sm text-muted-foreground">
                    No collaborators on your tasks yet — invite teammates.
                  </p>
                ) : (
                  <ul className="space-y-0 divide-y divide-border/60">
                    {topPeopleCompact.map((c) => {
                      const displayName =
                        c.firstName && c.lastName
                          ? `${c.firstName} ${c.lastName}`
                          : c.userName;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => navigate("/people")}
                            className="flex w-full items-center gap-2.5 py-2 text-left first:pt-0 last:pb-0 hover:bg-muted/30"
                          >
                            <UserAvatar user={c} size={32} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {displayName}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {c.email || "—"}
                              </p>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-card p-4 shadow-sm dark:border-border sm:p-5">
                <h2 className="mb-3 text-base font-semibold">
                  Tasks by priority
                </h2>
                <div className="space-y-2.5">
                  {tasksByPriority.rows.map((row) => (
                    <div key={row.label}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium">{row.label}</span>
                        <span className="tabular-nums text-muted-foreground">
                          {row.value}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            row.color,
                          )}
                          style={{
                            width: `${(row.value / tasksByPriority.total) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>

      <AdvancedFilters
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={handleApplyFilters}
        currentFilters={filters}
      />
    </>
  );
};
