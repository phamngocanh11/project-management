import React, { useId, useMemo, useState, useEffect, type FC } from "react";
import {
  TrendingUp,
  TrendingDown,
  FolderKanban,
  ChevronRight,
  Plus,
  Activity,
  FileText,
  CheckCircle,
  MessageSquare,
  User,
} from "lucide-react";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { analyticsAPI } from "../api/analytics";
import type { AnalyticsData, TeamMemberPerformance } from "../api/analytics";
import { Button } from "../components/ui/button";
import { useActivities } from "../hooks/useActivities";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { normalizeMongoId } from "../utils/idUtils";
import type { ActivityLog } from "../types";
import { cn } from "../lib/utils";
const activityIcons = {
  "task-created": FileText,
  "task-completed": CheckCircle,
  "task-updated": FileText,
  comment: MessageSquare,
  "member-added": User,
};

const activityIconColors: Record<ActivityLog["type"], string> = {
  "task-created": "text-primary",
  "task-completed": "text-emerald-600 dark:text-emerald-400",
  "task-updated": "text-muted-foreground",
  comment: "text-blue-600 dark:text-blue-400",
  "member-added": "text-amber-600 dark:text-amber-400",
};

function syntheticSeries(endValue: number, len: number): number[] {
  if (len <= 0) return [];
  if (len === 1) return [Math.round(endValue)];
  const start = Math.max(0, endValue * 0.35);
  return Array.from({ length: len }, (_, i) => {
    const t = i / (len - 1);
    const wobble = Math.sin(i * 0.7) * (endValue * 0.04);
    return Math.max(0, Math.round(start + (endValue - start) * t + wobble));
  });
}

/** Fixed px size so ResponsiveContainer never measures 0×0 inside flex rows */
const SPARK_W = 64;
const SPARK_H = 28;

const MiniSparkline: React.FC<{
  data: number[];
  strokeVar?: string;
  className?: string;
}> = ({ data, strokeVar = "var(--primary)", className }) => {
  const uid = useId().replace(/:/g, "");
  if (data.length === 0) {
    return (
      <div
        className={cn(
          "shrink-0 rounded-md bg-slate-100 dark:bg-muted/50",
          className,
        )}
        style={{ width: SPARK_W, height: SPARK_H }}
        aria-hidden
      />
    );
  }
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <div
      className={cn("shrink-0", className)}
      style={{ width: SPARK_W, height: SPARK_H }}
    >
      <ResponsiveContainer width={SPARK_W} height={SPARK_H}>
        <AreaChart
          data={chartData}
          margin={{ top: 2, right: 0, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeVar} stopOpacity={0.28} />
              <stop offset="100%" stopColor={strokeVar} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={strokeVar}
            fill={`url(#g-${uid})`}
            strokeWidth={1}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

const CollabAvatarFace: FC<{
  member: TeamMemberPerformance;
  stackIndex: number;
}> = ({ member, stackIndex }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = member.name[0]?.toUpperCase() ?? "?";
  const showImg = Boolean(member.avatarUrl) && !imgFailed;
  return (
    <div
      className="relative ring-2 ring-white dark:ring-card"
      style={{ zIndex: stackIndex + 1 }}
      title={`${member.name} · ${member.completed} done`}
    >
      {showImg ? (
        <img
          src={member.avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="h-7 w-7 rounded-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/15 text-[10px] font-bold text-blue-800 dark:bg-blue-500/20 dark:text-blue-200">
          {initial}
        </div>
      )}
    </div>
  );
};

const AnalyticsDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { workspaces } = useWorkspaces();
  const trendChartGradientId = useId().replace(/:/g, "");
  const [timeRange, setTimeRange] = useState<
    "day" | "week" | "month" | "quarter"
  >("month");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { activities, loading: actLoading } = useActivities(14);

  const inviteMembersHref = useMemo(() => {
    const w = workspaces[0];
    if (!w) return "/workspaces";
    const id = normalizeMongoId(w.id) ?? w.id;
    return `/workspaces/${id}?tab=members`;
  }, [workspaces]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await analyticsAPI.getAnalytics({ timeRange });
        setAnalytics(data);
      } catch (err) {
        console.error("Failed to fetch analytics:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load analytics",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [timeRange]);

  const formatTrend = (trend: number) => {
    if (trend === 0) return "0%";
    const sign = trend > 0 ? "+" : "";
    return `${sign}${trend}%`;
  };

  const getTrendIcon = (trend: number) => {
    if (trend >= 0) {
      return <TrendingUp size={12} />;
    }
    return <TrendingDown size={12} />;
  };

  const getTrendPillClass = (trend: number) =>
    trend >= 0
      ? "text-green-600 bg-green-50 dark:bg-emerald-950/40 dark:text-emerald-400"
      : "text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400";

  const totalPriorityTasks =
    analytics?.tasksByPriority.reduce((sum, item) => sum + item.value, 0) || 1;

  const trendChartData = useMemo(() => {
    if (!analytics?.trendData.length) return [];
    return analytics.trendData.map((d) => ({
      label: d.dayName,
      completed: d.completed,
      date: d.date,
    }));
  }, [analytics?.trendData]);

  const xAxisInterval = useMemo(() => {
    if (timeRange === "day") return 3;
    if (timeRange === "week") return 0;
    if (timeRange === "month") return 2;
    return 1;
  }, [timeRange]);

  const sparkLen = analytics?.trendData.length ?? 0;

  const sparkCompleted = useMemo(
    () => analytics?.trendData.map((d) => d.completed) ?? [],
    [analytics?.trendData],
  );

  const sparkInProgress = useMemo(() => {
    if (!analytics || sparkLen === 0) return [];
    return syntheticSeries(analytics.metrics.tasksInProgress.value, sparkLen);
  }, [analytics, sparkLen]);

  const sparkMembers = useMemo(() => {
    if (!analytics || sparkLen === 0) return [];
    return syntheticSeries(analytics.metrics.activeMembers.value, sparkLen);
  }, [analytics, sparkLen]);

  const sparkRate = useMemo(() => {
    if (!analytics || sparkLen === 0) return [];
    return syntheticSeries(analytics.metrics.completionRate.value, sparkLen);
  }, [analytics, sparkLen]);

  const formatRelative = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const overviewRows = analytics
    ? [
        {
          label: "Completed",
          value: analytics.metrics.tasksCompleted.value,
          trend: analytics.metrics.tasksCompleted.trend,
          spark: sparkCompleted,
          stroke: "var(--primary)",
        },
        {
          label: "In progress",
          value: analytics.metrics.tasksInProgress.value,
          trend: analytics.metrics.tasksInProgress.trend,
          spark: sparkInProgress,
          stroke: "var(--chart-4)",
        },
        {
          label: "Active members",
          value: analytics.metrics.activeMembers.value,
          trend: analytics.metrics.activeMembers.trend,
          spark: sparkMembers,
          stroke: "var(--chart-2)",
        },
        {
          label: "Completion rate",
          value: `${analytics.metrics.completionRate.value}%`,
          trend: analytics.metrics.completionRate.trend,
          spark: sparkRate,
          stroke: "var(--chart-3)",
        },
      ]
    : [];

  const projectsLimited = useMemo(
    () => (analytics?.projectsOverview ?? []).slice(0, 5),
    [analytics?.projectsOverview],
  );

  const topCollaborators = useMemo(() => {
    if (!analytics?.teamPerformance?.length) return [];
    return [...analytics.teamPerformance]
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 5);
  }, [analytics?.teamPerformance]);

  const collaboratorOverflow = Math.max(
    0,
    (analytics?.teamPerformance.length ?? 0) - topCollaborators.length,
  );

  return (
    <div className="p-4 sm:p-6 md:p-8 pb-12">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Page header — refined title + date range */}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
            Workspace Analytics Dashboard
          </h1>
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/30 p-1 shadow-sm">
            {(
              [
                ["day", "Day"],
                ["week", "Week"],
                ["month", "Month"],
                ["quarter", "Quarter"],
              ] as const
            ).map(([key, label]) => (
              <Button
                key={key}
                type="button"
                variant={timeRange === key ? "default" : "ghost"}
                size="sm"
                onClick={() => setTimeRange(key)}
                className="h-9 rounded-lg px-3 text-xs sm:text-sm"
              >
                {label}
              </Button>
            ))}
          </div>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-16 rounded-xl border border-border bg-card shadow-sm">
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <Button type="button" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        ) : analytics ? (
          <div className="space-y-6">
            {/* Compact stats: one row ~100–112px — label+value left, sparkline+trend right */}
            <section
              aria-label="Key metrics"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              {overviewRows.map((row) => (
                <div
                  key={row.label}
                  className="flex h-[104px] min-h-[100px] max-h-28 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm dark:border-slate-800 dark:bg-card dark:shadow-2xl dark:shadow-indigo-500/5 sm:px-4"
                >
                  <div className="min-w-0 flex flex-col justify-center gap-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-muted-foreground">
                      {row.label}
                    </p>
                    <span className="text-2xl font-extrabold tabular-nums leading-none tracking-tight text-slate-900 dark:text-foreground">
                      {row.value}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end justify-center gap-1">
                    <MiniSparkline data={row.spark} strokeVar={row.stroke} />
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                        getTrendPillClass(row.trend),
                      )}
                    >
                      {getTrendIcon(row.trend)}
                      {formatTrend(row.trend)}
                    </span>
                  </div>
                </div>
              ))}
            </section>

            {/* Main: ~70% trend + activity / ~30% sidebar */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-10 lg:items-stretch">
              <div className="flex h-full min-h-0 min-w-0 flex-col gap-5 lg:col-span-7">
                {/* Task completion trend — fixed height keeps left column predictable */}
                <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-card dark:shadow-2xl dark:shadow-indigo-500/5 sm:p-5">
                  <div className="mb-1 flex items-center gap-2">
                    <Activity className="h-4 w-4 shrink-0 text-primary" />
                    <h2 className="text-base font-semibold">
                      Task completion trend
                    </h2>
                  </div>
                  <p className="mb-3 text-xs text-muted-foreground">
                    Tasks moved to Done by completion time in range
                  </p>
                  {trendChartData.length > 0 ? (
                    <div className="relative h-[200px] w-full min-h-[200px] min-w-0 sm:h-[220px] sm:min-h-[220px] lg:max-h-[280px]">
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                        minWidth={0}
                        minHeight={200}
                      >
                        <AreaChart
                          data={trendChartData}
                          margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient
                              id={`trend-fill-${trendChartGradientId}`}
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="var(--primary)"
                                stopOpacity={0.28}
                              />
                              <stop
                                offset="100%"
                                stopColor="var(--primary)"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11 }}
                            tickLine={false}
                            axisLine={false}
                            interval={xAxisInterval}
                            className="text-muted-foreground"
                          />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickLine={false}
                            axisLine={false}
                            width={32}
                            allowDecimals={false}
                            className="text-muted-foreground"
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "8px",
                              border: "1px solid var(--border)",
                              fontSize: "12px",
                            }}
                            formatter={(value: number) => [
                              `${value}`,
                              "Completed",
                            ]}
                          />
                          <Area
                            type="monotone"
                            dataKey="completed"
                            stroke="var(--primary)"
                            strokeWidth={2}
                            fill={`url(#trend-fill-${trendChartGradientId})`}
                            fillOpacity={1}
                            dot={false}
                            activeDot={{ r: 4, strokeWidth: 0 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                      No completion data in this range
                    </div>
                  )}
                </section>

                {/* Recent activity — scroll cap keeps above-the-fold layout */}
                <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-card dark:shadow-2xl dark:shadow-indigo-500/5 sm:p-5">
                  <h2 className="mb-3 shrink-0 text-base font-semibold">
                    Recent activity
                  </h2>
                  {actLoading ? (
                    <p className="py-4 text-sm text-muted-foreground">
                      Loading…
                    </p>
                  ) : activities.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No recent activity
                    </p>
                  ) : (
                    <ul className="max-h-[min(500px,55vh)] divide-y divide-border/60 overflow-y-auto overscroll-contain pr-1">
                      {activities.map((activity) => {
                        const IconComponent = activityIcons[activity.type];
                        return (
                          <li
                            key={activity.id}
                            className="flex gap-2.5 py-2 first:pt-0 last:pb-0"
                          >
                            <div
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-muted/60",
                                activityIconColors[activity.type],
                              )}
                            >
                              <IconComponent className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm leading-snug">
                                <span className="font-medium text-slate-900 dark:text-foreground">
                                  {activity.user}
                                </span>
                                <span className="text-muted-foreground">
                                  {" "}
                                  {activity.action}{" "}
                                </span>
                                <span className="font-medium text-blue-600 hover:underline dark:text-blue-400">
                                  {activity.target}
                                </span>
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {formatRelative(activity.timestamp)}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </div>

              <div className="flex h-full min-h-0 min-w-0 flex-col gap-4 lg:col-span-3">
                <section className="shrink-0 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-card dark:shadow-2xl dark:shadow-indigo-500/5 sm:p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold">Projects</h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1 text-xs"
                      onClick={() => navigate("/projects")}
                    >
                      View all
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {(analytics.projectsOverview ?? []).length === 0 ? (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                      No projects yet
                    </p>
                  ) : (
                    <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
                      {projectsLimited.map((p) => (
                        <button
                          key={p.projectId}
                          type="button"
                          onClick={() => navigate(`/projects/${p.projectId}`)}
                          className="flex flex-col gap-1 rounded-lg bg-muted/25 p-2 text-left transition-colors hover:bg-muted/45 dark:bg-muted/10 dark:hover:bg-muted/25"
                        >
                          <div className="flex items-start gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                              <FolderKanban className="h-[15px] w-[15px]" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium leading-tight">
                                {p.name}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {p.workspaceName}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 pl-9">
                            {p.overdueCount > 0 && (
                              <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 dark:bg-red-500/12 dark:text-red-300">
                                Overdue {p.overdueCount}
                              </span>
                            )}
                            {p.inProgressCount > 0 && (
                              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/12 dark:text-amber-200">
                                In progress {p.inProgressCount}
                              </span>
                            )}
                            <span className="ml-auto tabular-nums text-[10px] text-slate-500 dark:text-muted-foreground">
                              {p.taskCount} tasks
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section className="shrink-0 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-card dark:shadow-2xl dark:shadow-indigo-500/5 sm:p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold">Collaborators</h2>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      aria-label="Invite member"
                      onClick={() => navigate(inviteMembersHref)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {analytics.teamPerformance.length === 0 ? (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                      No collaborators with assigned tasks
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[11px] text-muted-foreground">
                        Most active by completions
                      </p>
                      <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
                        <div className="flex -space-x-2 pl-0.5">
                          {topCollaborators.map((member, i) => (
                            <CollabAvatarFace
                              key={member.userId}
                              member={member}
                              stackIndex={i}
                            />
                          ))}
                          {collaboratorOverflow > 0 && (
                            <div
                              className="relative flex h-7 min-w-7 items-center justify-center rounded-full bg-muted px-1 text-[10px] font-semibold tabular-nums text-muted-foreground ring-2 ring-white dark:ring-card"
                              style={{ zIndex: topCollaborators.length + 2 }}
                              title={`${collaboratorOverflow} more`}
                            >
                              +{collaboratorOverflow}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                <section className="mt-auto flex h-60 shrink-0 flex-col rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-card dark:shadow-2xl dark:shadow-indigo-500/5 sm:p-4">
                  <h2 className="shrink-0 text-base font-semibold">
                    Tasks by priority
                  </h2>
                  {analytics.tasksByPriority.length > 0 ? (
                    <div className="mt-3 flex min-h-0 flex-1 flex-col justify-between gap-3 overflow-y-auto pr-0.5">
                      {analytics.tasksByPriority.map((item) => (
                        <div key={item.label} className="shrink-0">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="text-xs font-medium">
                              {item.label}
                            </span>
                            <span className="text-xs tabular-nums text-muted-foreground">
                              {item.value}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                item.color,
                              )}
                              style={{
                                width: `${(item.value / totalPriorityTasks) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="flex flex-1 items-center justify-center py-8 text-center text-sm text-muted-foreground">
                      No tasks by priority
                    </p>
                  )}
                </section>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AnalyticsDashboardPage;
