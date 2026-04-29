import type React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: "up" | "down";
  trendValue?: string;
  color?: "primary" | "accent" | "success" | "warning" | "error";
}

const colorClasses = {
  primary: "bg-primary/10 text-primary",
  accent: "bg-accent/10 text-accent",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  error: "bg-error/10 text-error",
};

export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon,
  trend,
  trendValue,
  color = "primary",
}) => {
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-card p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:shadow-2xl dark:shadow-indigo-500/5">
      <div className="flex items-start justify-between mb-3">
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClasses[color]}`}
        >
          {icon}
        </div>
        <div className="min-h-[18px]">
          {trend && (
            <div
              className={`flex items-center gap-1 text-xs font-medium ${
                trend === "up" ? "text-success" : "text-error"
              }`}
            >
              {trend === "up" ? (
                <TrendingUp size={14} />
              ) : (
                <TrendingDown size={14} />
              )}
              {trendValue}
            </div>
          )}
        </div>
      </div>
      <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-2xl font-bold leading-none">{value}</p>
    </div>
  );
};
