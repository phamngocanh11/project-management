import type React from "react";
import { useState } from "react";
import { Filter, X, Save } from "lucide-react";
import type { Task } from "../../types";

export interface FilterConfig {
  status?: Task["status"][];
  priority?: Task["priority"][];
  assignee?: string[];
  dueDate?: {
    from?: string;
    to?: string;
  };
  tags?: string[];
}

interface AdvancedFiltersProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: FilterConfig) => void;
  currentFilters: FilterConfig;
}

export const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({
  isOpen,
  onClose,
  onApply,
  currentFilters,
}) => {
  const [filters, setFilters] = useState<FilterConfig>(currentFilters);

  if (!isOpen) return null;

  const handleApply = () => {
    onApply(filters);
    onClose();
  };

  const handleReset = () => {
    setFilters({});
  };

  const toggleArrayFilter = <K extends keyof FilterConfig>(
    key: K,
    value: string
  ) => {
    setFilters((prev) => {
      const current = (prev[key] as string[]) || [];
      const isSelected = current.includes(value);
      return {
        ...prev,
        [key]: isSelected
          ? current.filter((v) => v !== value)
          : [...current, value],
      };
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-card">
          <div className="flex items-center gap-3">
            <Filter size={20} />
            <h2 className="text-xl font-bold">Advanced Filters</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium mb-3">Status</label>
            <div className="flex flex-wrap gap-2">
              {["todo", "in-progress", "in-review", "done"].map((status) => (
                <button
                  key={status}
                  onClick={() => toggleArrayFilter("status", status)}
                  className={`px-4 py-2 rounded-lg border transition-colors ${
                    filters.status?.includes(status as Task["status"])
                      ? "bg-primary text-background border-primary"
                      : "border-border hover:border-primary"
                  }`}
                >
                  {status.replace("-", " ")}
                </button>
              ))}
            </div>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block text-sm font-medium mb-3">Priority</label>
            <div className="flex flex-wrap gap-2">
              {["low", "medium", "high", "urgent"].map((priority) => (
                <button
                  key={priority}
                  onClick={() => toggleArrayFilter("priority", priority)}
                  className={`px-4 py-2 rounded-lg border transition-colors ${
                    filters.priority?.includes(priority as Task["priority"])
                      ? "bg-primary text-background border-primary"
                      : "border-border hover:border-primary"
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>

          {/* Due Date Filter */}
          <div>
            <label className="block text-sm font-medium mb-3">Due Date</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-2">
                  From
                </label>
                <input
                  type="date"
                  value={filters.dueDate?.from || ""}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      dueDate: { ...prev.dueDate, from: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-2">
                  To
                </label>
                <input
                  type="date"
                  value={filters.dueDate?.to || ""}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      dueDate: { ...prev.dueDate, to: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* Quick Date Filters */}
          <div>
            <label className="block text-sm font-medium mb-3">Quick Filters</label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const today = new Date().toISOString().split("T")[0];
                  setFilters((prev) => ({
                    ...prev,
                    dueDate: { from: today, to: today },
                  }));
                }}
                className="px-4 py-2 rounded-lg border border-border hover:border-primary transition-colors"
              >
                Today
              </button>
              <button
                onClick={() => {
                  const today = new Date();
                  const nextWeek = new Date(today);
                  nextWeek.setDate(today.getDate() + 7);
                  setFilters((prev) => ({
                    ...prev,
                    dueDate: {
                      from: today.toISOString().split("T")[0],
                      to: nextWeek.toISOString().split("T")[0],
                    },
                  }));
                }}
                className="px-4 py-2 rounded-lg border border-border hover:border-primary transition-colors"
              >
                Next 7 Days
              </button>
              <button
                onClick={() => {
                  const today = new Date();
                  setFilters((prev) => ({
                    ...prev,
                    dueDate: { to: today.toISOString().split("T")[0] },
                  }));
                }}
                className="px-4 py-2 rounded-lg border border-error/50 text-error hover:border-error transition-colors"
              >
                Overdue
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between p-6 border-t border-border sticky bottom-0 bg-card">
          <button
            onClick={handleReset}
            className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            Reset All
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors"
            >
              <Filter size={18} />
              Apply Filters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
