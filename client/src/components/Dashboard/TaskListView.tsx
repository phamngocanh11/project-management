"use client";

import type React from "react";
import { useState } from "react";
import type { Task } from "../../types";
import { Calendar, AlertCircle, Trash2, Edit2, Check, X } from "lucide-react";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { TaskContextMenu } from "../Task/TaskContextMenu";

interface TaskListViewProps {
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
  onTaskDelete?: (taskId: string) => void;
  onTaskUpdate?: (taskId: string, updates: Partial<Task>) => void;
}

const priorityColors = {
  low: "bg-info/10 text-info border-info/30",
  medium: "bg-warning/10 text-warning border-warning/30",
  high: "bg-error/10 text-error border-error/30",
  urgent: "bg-error/20 text-error border-error/50",
};

const statusColors = {
  todo: "text-gray-600 dark:text-gray-400",
  "in-progress": "text-primary",
  "in-review": "text-accent",
  done: "text-success",
};

const statusLabels = {
  todo: "To Do",
  "in-progress": "In Progress",
  "in-review": "In Review",
  done: "Done",
};

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  onTaskClick,
  onTaskDelete,
  onTaskUpdate,
}) => {
  const { canEditProject, canDeleteTask } = usePermissions();
  const [editingCell, setEditingCell] = useState<{
    taskId: string;
    field: "title" | "status" | "priority" | "dueDate";
  } | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [contextMenu, setContextMenu] = useState<{
    task: Task;
    position: { x: number; y: number };
  } | null>(null);

  const startEditing = (
    taskId: string,
    field: "title" | "status" | "priority" | "dueDate",
    currentValue: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!canEditProject()) return;
    setEditingCell({ taskId, field });
    setEditValue(currentValue);
  };

  const saveEdit = (taskId: string, field: string) => {
    if (editValue.trim() && onTaskUpdate) {
      onTaskUpdate(taskId, { [field]: editValue });
    }
    setEditingCell(null);
    setEditValue("");
  };

  const cancelEdit = () => {
    setEditingCell(null);
    setEditValue("");
  };

  const handleKeyDown = (
    e: React.KeyboardEvent,
    taskId: string,
    field: string
  ) => {
    if (e.key === "Enter") {
      saveEdit(taskId, field);
    } else if (e.key === "Escape") {
      cancelEdit();
    }
  };

  return (
    <div className="space-y-3">
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <AlertCircle
            size={64}
            className="mx-auto text-gray-600 dark:text-gray-400 mb-3 opacity-50"
          />
          <p className="text-gray-600 dark:text-gray-400">No tasks found</p>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-sm min-w-[600px]">
            <thead className="bg-surface/50 border-b border-border">
              <tr>
                <th className="text-left py-3 px-2 sm:px-4 font-medium text-gray-600 dark:text-gray-400">
                  Task
                </th>
                <th className="text-left py-3 px-2 sm:px-4 font-medium text-gray-600 dark:text-gray-400 hidden sm:table-cell">
                  Status
                </th>
                <th className="text-left py-3 px-2 sm:px-4 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">
                  Priority
                </th>
                <th className="text-left py-3 px-2 sm:px-4 font-medium text-gray-600 dark:text-gray-400 hidden lg:table-cell">
                  Assignee
                </th>
                <th className="text-left py-3 px-2 sm:px-4 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">
                  Due Date
                </th>
                <th className="text-right py-3 px-2 sm:px-4 font-medium text-gray-600 dark:text-gray-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tasks.map((task) => (
                <tr
                  key={task.id}
                  className="hover:bg-surface/40 transition-colors cursor-pointer"
                  onClick={() => onTaskClick?.(task)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({
                      task,
                      position: { x: e.clientX, y: e.clientY },
                    });
                  }}
                >
                  <td
                    className="py-3 px-4"
                    onClick={(e) =>
                      startEditing(task.id, "title", task.title, e)
                    }
                  >
                    {editingCell?.taskId === task.id &&
                    editingCell?.field === "title" ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, task.id, "title")}
                          className="flex-1 px-2 py-1 bg-input border border-primary rounded focus:outline-none text-sm"
                          autoFocus
                        />
                        <button
                          onClick={() => saveEdit(task.id, "title")}
                          className="p-1 hover:bg-success/10 text-success rounded"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1 hover:bg-error/10 text-error rounded"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="font-medium line-clamp-1 hover:text-primary transition-colors">
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {task.assignee ? (
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                          {task.assignee.userName?.[0]?.toUpperCase() || "?"}
                        </div>
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {task.assignee.firstName && task.assignee.lastName
                            ? `${task.assignee.firstName} ${task.assignee.lastName}`
                            : task.assignee.userName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        Unassigned
                      </span>
                    )}
                  </td>
                  <td
                    className="py-3 px-4"
                    onClick={(e) =>
                      startEditing(task.id, "priority", task.priority, e)
                    }
                  >
                    {editingCell?.taskId === task.id &&
                    editingCell?.field === "priority" ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, task.id, "priority")}
                          className="px-2 py-1 bg-input border border-primary rounded focus:outline-none text-sm"
                          autoFocus
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>
                        <button
                          onClick={() => saveEdit(task.id, "priority")}
                          className="p-1 hover:bg-success/10 text-success rounded"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1 hover:bg-error/10 text-error rounded"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium border ${
                          priorityColors[task.priority]
                        } hover:opacity-80 cursor-pointer transition-opacity`}
                      >
                        {task.priority}
                      </span>
                    )}
                  </td>
                  <td
                    className="py-3 px-4"
                    onClick={(e) =>
                      startEditing(task.id, "status", task.status, e)
                    }
                  >
                    {editingCell?.taskId === task.id &&
                    editingCell?.field === "status" ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, task.id, "status")}
                          className="px-2 py-1 bg-input border border-primary rounded focus:outline-none text-sm"
                          autoFocus
                        >
                          <option value="todo">To Do</option>
                          <option value="in-progress">In Progress</option>
                          <option value="in-review">In Review</option>
                          <option value="done">Done</option>
                        </select>
                        <button
                          onClick={() => saveEdit(task.id, "status")}
                          className="p-1 hover:bg-success/10 text-success rounded"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1 hover:bg-error/10 text-error rounded"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-medium ${
                          statusColors[task.status]
                        } capitalize hover:underline cursor-pointer`}
                      >
                        {task.status.replace("-", " ")}
                      </span>
                    )}
                  </td>
                  <td
                    className="py-3 px-4"
                    onClick={(e) =>
                      startEditing(
                        task.id,
                        "dueDate",
                        task.dueDate || "",
                        e
                      )
                    }
                  >
                    {editingCell?.taskId === task.id &&
                    editingCell?.field === "dueDate" ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="date"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, task.id, "dueDate")}
                          className="px-2 py-1 bg-input border border-primary rounded focus:outline-none text-sm"
                          autoFocus
                        />
                        <button
                          onClick={() => saveEdit(task.id, "dueDate")}
                          className="p-1 hover:bg-success/10 text-success rounded"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1 hover:bg-error/10 text-error rounded"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : task.dueDate ? (
                      <div className="flex items-center gap-1 hover:text-primary transition-colors cursor-pointer">
                        <Calendar size={14} />
                        <span className="text-xs">
                          {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-600 dark:text-gray-400 hover:text-primary transition-colors cursor-pointer">
                        No due date
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Protected requirePermission={canEditProject}>
                        <button className="p-1 hover:bg-surface rounded transition-colors">
                          <Edit2 size={16} />
                        </button>
                      </Protected>
                      <Protected requirePermission={canDeleteTask}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onTaskDelete?.(task.id);
                          }}
                          className="p-1 hover:bg-error/10 text-error rounded transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </Protected>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Context Menu */}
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
            // TODO: Implement duplicate
            console.log("Duplicate task:", task);
          }}
          onCopyLink={(taskId) => {
            // Copy current page URL instead of task URL
            navigator.clipboard.writeText(window.location.href);
            // TODO: Show toast notification
          }}
          onOpenInNewTab={(projectId) => {
            if (projectId) {
              window.open(`/projects/${projectId}`, "_blank");
            }
          }}
        />
      )}
    </div>
  );
};
