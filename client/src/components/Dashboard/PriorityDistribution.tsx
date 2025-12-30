import type React from "react";
import { PieChart } from "lucide-react";

interface PriorityDistributionProps {
  data: { label: string; value: number; color: string }[];
}

export const PriorityDistribution: React.FC<PriorityDistributionProps> = ({ data }) => {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="p-6 bg-card border border-border rounded-xl">
      <div className="flex items-center gap-3 mb-6">
        <PieChart size={20} className="text-primary" />
        <h2 className="text-xl font-semibold">Tasks by Priority</h2>
      </div>
      <div className="space-y-4">
        {data.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">{item.label}</span>
              <span className="text-sm text-muted-foreground">
                {item.value} ({Math.round((item.value / total) * 100)}%)
              </span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full ${item.color} rounded-full transition-all`}
                style={{ width: `${(item.value / total) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
