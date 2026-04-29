"use client";

import type React from "react";
import { useState } from "react";
import type { Task } from "../../types";
import { TaskCard } from "./TaskCard";
import { TaskContextMenu } from "../Task/TaskContextMenu";
import { Plus } from "lucide-react";

interface KanbanBoardProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
  onStatusChange?: (taskId: string, newStatus: Task["status"]) => void;
  onTaskUpdate?: (taskId: string, updates: Partial<Task>) => void;
  onTaskDelete?: (taskId: string) => void;
  onCreateTask?: (status: Task["status"]) => void;
}

const statuses: Task["status"][] = [
  "todo",
  "in-progress",
  "in-review",
  "done",
];
const statusLabels = {
  todo: "To Do",
  "in-progress": "In Progress",
  "in-review": "In Review",
  done: "Done",
};

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  onTaskClick,
  onStatusChange,
  onTaskUpdate,
  onTaskDelete,
  onCreateTask,
}) => {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    task: Task;
    position: { x: number; y: number };
  } | null>(null);

  const getTasksByStatus = (status: Task["status"]) =>
    tasks.filter((task) => task.status === status);

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (status: Task["status"]) => {
    if (draggedTask && onStatusChange) {
      onStatusChange(draggedTask.id, status);
      setDraggedTask(null);
    }
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {statuses.map((status) => (
          <div
            key={status}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(status)}
            className="flex min-w-0 flex-shrink-0 flex-col sm:w-full"
          >
            <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-foreground">
                {statusLabels[status]}
              </h3>
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums dark:bg-muted dark:text-muted-foreground">
                {getTasksByStatus(status).length}
              </span>
            </div>

            <div className="flex min-h-[min(420px,50vh)] flex-col gap-2 rounded-xl bg-slate-50/80 p-2 dark:bg-muted/30 sm:min-h-[480px] sm:p-2.5">
              <div className="min-h-0 flex-1 space-y-2">
                {getTasksByStatus(status).map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task)}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <TaskCard
                      task={task}
                      onClick={() => onTaskClick?.(task)}
                      onUpdate={onTaskUpdate}
                      onDelete={onTaskDelete}
                      onContextMenu={(t, position) =>
                        setContextMenu({ task: t, position })
                      }
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onCreateTask?.(status)}
                className="flex w-full items-center justify-center gap-2 rounded-lg p-2 text-sm text-slate-500 transition-colors hover:bg-slate-200/50 hover:text-slate-900 dark:hover:bg-muted/60 dark:hover:text-foreground"
              >
                <Plus size={16} strokeWidth={2} />
                Add task
              </button>
            </div>
          </div>
        ))}
      </div>

      {contextMenu && (
        <TaskContextMenu
          task={contextMenu.task}
          position={contextMenu.position}
          onClose={() => setContextMenu(null)}
          onMarkComplete={(taskId) => {
            const newStatus =
              contextMenu.task.status === "done" ? "todo" : "done";
            onTaskUpdate?.(taskId, { status: newStatus });
          }}
          onDelete={(taskId) => {
            if (window.confirm("Are you sure you want to delete this task?")) {
              onTaskDelete?.(taskId);
            }
          }}
          onEdit={(task) => {
            onTaskClick?.(task);
          }}
          onDuplicate={(task) => {
            console.log("Duplicate task:", task);
          }}
          onCopyLink={() => {
            void navigator.clipboard.writeText(window.location.href);
          }}
          onOpenInNewTab={(pid) => {
            if (pid) {
              window.open(`/projects/${pid}`, "_blank");
            }
          }}
        />
      )}
    </div>
  );
};
