import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Users,
  CheckCircle,
  Clock,
  BarChart3,
  PieChart,
} from "lucide-react";
import { analyticsAPI } from "../api/analytics";
import type { AnalyticsData } from "../api/analytics";

const AnalyticsDashboardPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState<"week" | "month" | "quarter">(
    "month"
  );
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          err instanceof Error ? err.message : "Failed to load analytics"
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
      return <TrendingUp size={14} />;
    }
    return <TrendingDown size={14} />;
  };

  const getTrendColor = (trend: number) => {
    if (trend >= 0) return "text-success";
    return "text-error";
  };

  // Calculate max value for trend chart
  const maxTrendValue = analytics?.trendData.length
    ? Math.max(...analytics.trendData.map((d) => d.completed), 1)
    : 100;

  // Calculate total for priority chart
  const totalPriorityTasks =
    analytics?.tasksByPriority.reduce((sum, item) => sum + item.value, 0) || 1;

  return (
    <div className="p-4 sm:p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 md:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">
                Analytics Dashboard
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base">
                Track your team's performance and productivity
              </p>
            </div>
            <div className="flex items-center gap-1 sm:gap-2 bg-surface border border-border rounded-lg p-1">
              <button
                onClick={() => setTimeRange("week")}
                className={`px-4 py-2 rounded transition-colors ${
                  timeRange === "week"
                    ? "bg-primary text-background"
                    : "hover:bg-surface-light"
                }`}
              >
                Week
              </button>
              <button
                onClick={() => setTimeRange("month")}
                className={`px-4 py-2 rounded transition-colors ${
                  timeRange === "month"
                    ? "bg-primary text-background"
                    : "hover:bg-surface-light"
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setTimeRange("quarter")}
                className={`px-4 py-2 rounded transition-colors ${
                  timeRange === "quarter"
                    ? "bg-primary text-background"
                    : "hover:bg-surface-light"
                }`}
              >
                Quarter
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <p className="text-error mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-primary text-background rounded-lg"
              >
                Retry
              </button>
            </div>
          ) : analytics ? (
            <>
              {/* Key Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 md:mb-8">
                <div className="p-6 bg-card border border-border rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <CheckCircle size={24} className="text-success" />
                    </div>
                    <span
                      className={`text-xs font-medium flex items-center gap-1 ${getTrendColor(
                        analytics.metrics.tasksCompleted.trend
                      )}`}
                    >
                      {getTrendIcon(analytics.metrics.tasksCompleted.trend)}
                      {formatTrend(analytics.metrics.tasksCompleted.trend)}
                    </span>
                  </div>
                  <p className="text-3xl font-bold mb-1">
                    {analytics.metrics.tasksCompleted.value}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Tasks Completed
                  </p>
                </div>

                <div className="p-6 bg-card border border-border rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                      <Clock size={24} className="text-warning" />
                    </div>
                    <span
                      className={`text-xs font-medium flex items-center gap-1 ${getTrendColor(
                        analytics.metrics.tasksInProgress.trend
                      )}`}
                    >
                      {getTrendIcon(analytics.metrics.tasksInProgress.trend)}
                      {formatTrend(analytics.metrics.tasksInProgress.trend)}
                    </span>
                  </div>
                  <p className="text-3xl font-bold mb-1">
                    {analytics.metrics.tasksInProgress.value}
                  </p>
                  <p className="text-sm text-muted-foreground">In Progress</p>
                </div>

                <div className="p-6 bg-card border border-border rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Users size={24} className="text-primary" />
                    </div>
                    <span
                      className={`text-xs font-medium flex items-center gap-1 ${getTrendColor(
                        analytics.metrics.activeMembers.trend
                      )}`}
                    >
                      {getTrendIcon(analytics.metrics.activeMembers.trend)}
                      {formatTrend(analytics.metrics.activeMembers.trend)}
                    </span>
                  </div>
                  <p className="text-3xl font-bold mb-1">
                    {analytics.metrics.activeMembers.value}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Active Members
                  </p>
                </div>

                <div className="p-6 bg-card border border-border rounded-xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center">
                      <BarChart3 size={24} className="text-purple-500" />
                    </div>
                    <span
                      className={`text-xs font-medium flex items-center gap-1 ${getTrendColor(
                        analytics.metrics.completionRate.trend
                      )}`}
                    >
                      {getTrendIcon(analytics.metrics.completionRate.trend)}
                      {formatTrend(analytics.metrics.completionRate.trend)}
                    </span>
                  </div>
                  <p className="text-3xl font-bold mb-1">
                    {analytics.metrics.completionRate.value}%
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Completion Rate
                  </p>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 md:mb-8">
                <div className="p-6 bg-card border border-border rounded-xl">
                  <div className="flex items-center gap-3 mb-6">
                    <BarChart3 size={20} className="text-primary" />
                    <h2 className="text-xl font-semibold">
                      Task Completion Trend
                    </h2>
                  </div>
                  {analytics.trendData.length > 0 ? (
                    <div className="h-64 flex items-end justify-between gap-2">
                      {analytics.trendData.map((dataPoint, i) => {
                        const height =
                          maxTrendValue > 0
                            ? (dataPoint.completed / maxTrendValue) * 100
                            : 0;
                        return (
                          <div
                            key={i}
                            className="flex-1 flex flex-col items-center gap-2"
                          >
                            <div
                              className="w-full bg-linear-to-t from-primary to-primary/50 rounded-t-lg transition-all hover:opacity-80"
                              style={{ height: `${height}%` }}
                              title={`${dataPoint.completed} tasks`}
                            />
                            <span className="text-xs text-muted-foreground">
                              {dataPoint.dayName}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      No data available
                    </div>
                  )}
                </div>

                <div className="p-6 bg-card border border-border rounded-xl">
                  <div className="flex items-center gap-3 mb-6">
                    <PieChart size={20} className="text-primary" />
                    <h2 className="text-xl font-semibold">Tasks by Priority</h2>
                  </div>
                  {analytics.tasksByPriority.length > 0 ? (
                    <div className="space-y-4">
                      {analytics.tasksByPriority.map((item) => (
                        <div key={item.label}>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">
                              {item.label}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {item.value}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full ${item.color} rounded-full transition-all`}
                              style={{
                                width: `${
                                  (item.value / totalPriorityTasks) * 100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No tasks by priority
                    </div>
                  )}
                </div>
              </div>

              {/* Team Performance */}
              <div className="p-6 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-6">
                  <Users size={20} className="text-primary" />
                  <h2 className="text-xl font-semibold">Team Performance</h2>
                </div>
                {analytics.teamPerformance.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left py-3 px-4 font-medium text-sm">
                            Member
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-sm">
                            Tasks Completed
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-sm">
                            In Progress
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-sm">
                            Completion Rate
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {analytics.teamPerformance.map((member) => {
                          const avatarInitial =
                            member.name[0]?.toUpperCase() || "?";
                          return (
                            <tr
                              key={member.userId}
                              className="hover:bg-muted/30 transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  {member.avatarUrl ? (
                                    <img
                                      src={member.avatarUrl}
                                      alt={member.name}
                                      className="w-8 h-8 rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-sm">
                                      {avatarInitial}
                                    </div>
                                  )}
                                  <span className="font-medium">
                                    {member.name}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-4">{member.completed}</td>
                              <td className="py-3 px-4">{member.inProgress}</td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden max-w-[100px]">
                                    <div
                                      className="h-full bg-success rounded-full"
                                      style={{
                                        width: `${member.completionRate}%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-sm font-medium">
                                    {member.completionRate}%
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No team performance data available
                  </div>
                )}
              </div>
            </>
          ) : null}
    </div>
  );
};

export default AnalyticsDashboardPage;
