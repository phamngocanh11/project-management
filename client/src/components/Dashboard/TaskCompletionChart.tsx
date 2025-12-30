import type React from "react";
import { BarChart3 } from "lucide-react";

interface TaskCompletionChartProps {
  data: { label: string; value: number }[];
}

export const TaskCompletionChart: React.FC<TaskCompletionChartProps> = ({ data }) => {
  const maxValue = Math.max(...data.map((d) => d.value));

  return (
    <div className="p-6 bg-card border border-border rounded-xl">
      <div className="flex items-center gap-3 mb-6">
        <BarChart3 size={20} className="text-primary" />
        <h2 className="text-xl font-semibold">Task Completion Trend</h2>
      </div>
      <div className="h-64 flex items-end justify-between gap-2">
        {data.map((item, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-2">
            <div className="relative w-full group">
              <div
                className="w-full bg-gradient-to-t from-primary to-primary/50 rounded-t-lg transition-all hover:opacity-80 cursor-pointer"
                style={{ height: `${(item.value / maxValue) * 100}%`, minHeight: "200px" }}
              />
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-foreground text-background px-2 py-1 rounded text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {item.value} tasks
              </div>
            </div>
            <span className="text-xs text-muted-foreground">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
