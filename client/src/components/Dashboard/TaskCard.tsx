"use client";

import type React from "react";
import { useState } from "react";
import type { Task } from "../../types";
import { Calendar, Check, X } from "lucide-react";
import { cn } from "../../lib/utils";

interface TaskCardProps {
  task: Task;
  onClick?: () => void;
  onUpdate?: (taskId: string, updates: Partial<Task>) => void;
  onDelete?: (taskId: string) => void;
  onContextMenu?: (task: Task, position: { x: number; y: number }) => void;
}

const priorityPill: Record<Task["priority"], string> = {
  low: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  medium: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  high: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-200",
  urgent: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-300",
};

const statusLeftAccent: Record<Task["status"], string> = {
  todo: "border-l-slate-300",
  "in-progress": "border-l-blue-500",
  "in-review": "border-l-amber-500",
  done: "border-l-emerald-500",
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onClick,
  onUpdate,
  onContextMenu,
}) => {
  const [isEditingPriority, setIsEditingPriority] = useState(false);
  const [editPriority, setEditPriority] = useState(task.priority);

  const handlePriorityClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditingPriority(true);
  };

  const savePriority = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onUpdate) {
      onUpdate(task.id, { priority: editPriority });
    }
    setIsEditingPriority(false);
  };

  const cancelPriority = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditPriority(task.priority);
    setIsEditingPriority(false);
  };

  return (
    <div
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu?.(task, { x: e.clientX, y: e.clientY });
      }}
      className={cn(
        "cursor-pointer rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-all hover:border-slate-300 hover:shadow dark:border-border dark:bg-card",
        "border-l-[3px]",
        statusLeftAccent[task.status],
        "hover:scale-[1.01] active:scale-[0.99]"
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="line-clamp-2 flex-1 text-sm font-semibold text-slate-900 dark:text-foreground">
          {task.title}
        </h3>
        {isEditingPriority ? (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <select
              value={editPriority}
              onChange={(e) =>
                setEditPriority(e.target.value as Task["priority"])
              }
              className="rounded border border-slate-200 bg-white px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-border dark:bg-card"
              autoFocus
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              type="button"
              onClick={savePriority}
              className="rounded p-1 text-emerald-600 hover:bg-emerald-50"
            >
              <Check size={14} />
            </button>
            <button
              type="button"
              onClick={cancelPriority}
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handlePriorityClick}
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
              priorityPill[task.priority],
              "cursor-pointer hover:opacity-90"
            )}
          >
            {task.priority}
          </button>
        )}
      </div>

      {task.description && (
        <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-muted-foreground">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1.5">
          {task.assignee && (
            <>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-muted dark:text-foreground">
                {task.assignee.userName?.[0]?.toUpperCase() || "?"}
              </div>
              <span className="truncate font-medium text-slate-600 dark:text-muted-foreground">
                {task.assignee.firstName && task.assignee.lastName
                  ? `${task.assignee.firstName} ${task.assignee.lastName}`
                  : task.assignee.userName}
              </span>
            </>
          )}
        </div>
        {task.dueDate && (
          <div className="flex shrink-0 items-center gap-1">
            <Calendar size={12} className="opacity-70" />
            <span className="whitespace-nowrap">
              {new Date(task.dueDate).toLocaleDateString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
