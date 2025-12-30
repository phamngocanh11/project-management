"use client"

import type React from "react"
import { useState } from "react"
import type { Task } from "../../types"
import { Calendar, User, Check, X } from "lucide-react"

interface TaskCardProps {
  task: Task
  onClick?: () => void
  onUpdate?: (taskId: string, updates: Partial<Task>) => void
  onDelete?: (taskId: string) => void
  onContextMenu?: (task: Task, position: { x: number; y: number }) => void
}

const priorityColors = {
  low: "bg-info/15 text-info border-info/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  high: "bg-error/15 text-error border-error/30",
  urgent: "bg-error/20 text-error border-error/40",
}

const statusBgColors = {
  todo: "bg-muted/30",
  "in-progress": "bg-primary/10",
  "in-review": "bg-accent/10",
  done: "bg-success/10",
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, onClick, onUpdate, onDelete, onContextMenu }) => {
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
      className={`p-4 rounded-xl border border-border cursor-pointer hover:border-primary/50 transition-all hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] bg-card ${statusBgColors[task.status]}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="font-semibold text-sm flex-1 line-clamp-2 text-foreground">{task.title}</h3>
        {isEditingPriority ? (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <select
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value as Task["priority"])}
              className="px-2 py-1 bg-input border border-primary rounded text-xs focus:outline-none"
              autoFocus
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              onClick={savePriority}
              className="p-1 hover:bg-success/10 text-success rounded"
            >
              <Check size={14} />
            </button>
            <button
              onClick={cancelPriority}
              className="p-1 hover:bg-error/10 text-error rounded"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <span
            onClick={handlePriorityClick}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border ${priorityColors[task.priority]} hover:opacity-80 cursor-pointer transition-opacity`}
          >
            {task.priority}
          </span>
        )}
      </div>

      {task.description && (
        <p className="text-xs text-muted-foreground mb-4 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {task.assignee && (
            <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
              <div className="w-5 h-5 rounded-full gradient-primary flex items-center justify-center text-background text-[10px] font-bold flex-shrink-0">
                {task.assignee.userName?.[0]?.toUpperCase() || "?"}
              </div>
              <span className="font-medium truncate">
                {task.assignee.firstName && task.assignee.lastName
                  ? `${task.assignee.firstName} ${task.assignee.lastName}`
                  : task.assignee.userName}
              </span>
            </div>
          )}
        </div>
        {task.dueDate && (
          <div className="flex items-center gap-1.5 text-muted-foreground flex-shrink-0">
            <Calendar size={14} />
            <span className="font-medium whitespace-nowrap">{new Date(task.dueDate).toLocaleDateString()}</span>
          </div>
        )}
      </div>
    </div>
  )
}
