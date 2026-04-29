import type React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useResolvedDarkMode } from "../../hooks/useTheme";

interface TaskChartProps {
  data: Array<{ name: string; value: number }>;
  type?: "bar" | "pie";
}

const PIE_COLORS = [
  "#6366f1",
  "#818cf8",
  "#a78bfa",
  "#34d399",
  "#fbbf24",
];

export const TaskChart: React.FC<TaskChartProps> = ({ data, type = "bar" }) => {
  const isDark = useResolvedDarkMode();
  const gridStroke = isDark ? "rgba(51, 65, 85, 0.5)" : "rgba(226, 232, 240, 0.9)";
  const axisStroke = isDark ? "#94a3b8" : "#64748b";
  const tooltipBg = isDark ? "rgba(15, 23, 42, 0.96)" : "rgba(255, 255, 255, 0.98)";
  const tooltipBorder = isDark ? "rgba(51, 65, 85, 0.8)" : "rgba(226, 232, 240, 1)";

  return (
    <div className="rounded-lg border border-slate-200 bg-card p-6 dark:border-slate-800">
      <h3 className="mb-4 font-semibold text-slate-900 dark:text-slate-50">Task Distribution</h3>
      <ResponsiveContainer width="100%" height={300}>
        {type === "bar" ? (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="name" stroke={axisStroke} tick={{ fontSize: 12 }} />
            <YAxis stroke={axisStroke} tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                border: `1px solid ${tooltipBorder}`,
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} />
          </BarChart>
        ) : (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                border: `1px solid ${tooltipBorder}`,
                borderRadius: "8px",
              }}
            />
          </PieChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};
