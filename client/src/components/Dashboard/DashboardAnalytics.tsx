import type React from "react";
import { TrendingUp, CheckCircle, Clock, AlertCircle } from "lucide-react";
import type { Task } from "../../types";

interface DashboardAnalyticsProps {
  tasks: Task[];
}

export const DashboardAnalytics: React.FC<DashboardAnalyticsProps> = ({ tasks }) => {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const inProgressTasks = tasks.filter((t) => t.status === "in-progress").length;
  const overdueTasks = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "done"
  ).length;

  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  const stats = [
    {
      label: "Total Tasks",
      value: totalTasks,
      icon: CheckCircle,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      label: "Completed",
      value: completedTasks,
      icon: CheckCircle,
      color: "text-success",
      bgColor: "bg-success/10",
      percentage: completionRate.toFixed(0) + "%",
    },
    {
      label: "In Progress",
      value: inProgressTasks,
      icon: Clock,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
    {
      label: "Overdue",
      value: overdueTasks,
      icon: AlertCircle,
      color: "text-error",
      bgColor: "bg-error/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="flex h-full flex-col rounded-xl border border-slate-200 bg-card p-4 shadow-sm transition-all hover:border-primary/50 dark:border-slate-800 dark:shadow-2xl dark:shadow-indigo-500/5"
        >
          <div className="flex items-start justify-between mb-3">
            <div
              className={`w-10 h-10 ${stat.bgColor} rounded-lg flex items-center justify-center`}
            >
              <stat.icon size={20} className={stat.color} />
            </div>
            <div className="min-h-[18px]">
              {stat.percentage && (
                <span className="text-xs font-medium text-success flex items-center gap-1">
                  <TrendingUp size={12} />
                  {stat.percentage}
                </span>
              )}
            </div>
          </div>
          <p className="text-2xl font-bold leading-none mb-1">{stat.value}</p>
          <p className="text-xs text-muted-foreground">{stat.label}</p>
        </div>
      ))}
    </div>
  );
};
