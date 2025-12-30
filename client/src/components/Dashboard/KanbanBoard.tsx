"use client"

import type React from "react"
import { useState } from "react"
import type { Task } from "../../types"
import { TaskCard } from "./TaskCard"
import { TaskContextMenu } from "../Task/TaskContextMenu"
import { Plus } from "lucide-react"

interface KanbanBoardProps {
  tasks: Task[]
  onTaskClick?: (task: Task) => void
  onStatusChange?: (taskId: string, newStatus: Task["status"]) => void
  onTaskUpdate?: (taskId: string, updates: Partial<Task>) => void
  onTaskDelete?: (taskId: string) => void
  onCreateTask?: (status: Task["status"]) => void
}

const statuses: Task["status"][] = ["todo", "in-progress", "in-review", "done"]
const statusLabels = {
  todo: "To Do",
  "in-progress": "In Progress",
  "in-review": "In Review",
  done: "Done",
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ tasks, onTaskClick, onStatusChange, onTaskUpdate, onTaskDelete, onCreateTask }) => {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null)
  const [contextMenu, setContextMenu] = useState<{
    task: Task;
    position: { x: number; y: number };
  } | null>(null);

  const getTasksByStatus = (status: Task["status"]) => {
    return tasks.filter((task) => task.status === status)
  }

  const handleDragStart = (task: Task) => {
    setDraggedTask(task)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (status: Task["status"]) => {
    if (draggedTask && onStatusChange) {
      onStatusChange(draggedTask.id, status)
      setDraggedTask(null)
    }
  }

  const statusColors = {
    todo: "border-l-4 border-l-muted-foreground",
    "in-progress": "border-l-4 border-l-primary",
    "in-review": "border-l-4 border-l-accent",
    done: "border-l-4 border-l-success",
  }

  return (
    <div className="overflow-x-auto pb-4 -mx-4 sm:mx-0 px-4 sm:px-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 min-w-max sm:min-w-0">
        {statuses.map((status) => (
          <div
            key={status}
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(status)}
            className="flex-shrink-0 w-[280px] sm:w-full"
          >
            <div className="flex items-center justify-between mb-4 sm:mb-5">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base sm:text-lg text-foreground">{statusLabels[status]}</h3>
              </div>
              <span className="px-2 sm:px-3 py-1 text-xs font-semibold bg-card border border-border rounded-full text-muted-foreground">
                {getTasksByStatus(status).length}
              </span>
            </div>

            <div className={`space-y-3 min-h-[400px] sm:min-h-[500px] bg-card/50 backdrop-blur-sm border border-border rounded-xl sm:rounded-2xl p-3 sm:p-4 ${statusColors[status]}`}>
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
                    onContextMenu={(task, position) => setContextMenu({ task, position })}
                  />
                </div>
              ))}

              <button
                onClick={() => onCreateTask?.(status)}
                className="w-full py-3 text-muted-foreground hover:text-primary transition-all flex items-center justify-center gap-2 text-sm font-medium border-2 border-dashed border-border rounded-xl hover:border-primary/50 hover:bg-primary/5"
              >
                <Plus size={18} />
                Add task
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <TaskContextMenu
          task={contextMenu.task}
          position={contextMenu.position}
          onClose={() => setContextMenu(null)}
          onMarkComplete={(taskId) => {
            const newStatus = contextMenu.task.status === "done" ? "todo" : "done";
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
          onCopyLink={(taskId) => {
            // Copy current page URL instead of task URL
            navigator.clipboard.writeText(window.location.href);
          }}
          onOpenInNewTab={(projectId) => {
            if (projectId) {
              window.open(`/projects/${projectId}`, "_blank");
            }
          }}
        />
      )}
    </div>
  )
}
