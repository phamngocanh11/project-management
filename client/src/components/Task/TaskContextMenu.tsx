"use client";

import type React from "react";
import { useEffect, useRef } from "react";
import {
  Check,
  Trash2,
  Link as LinkIcon,
  ExternalLink,
  Copy,
  Edit,
  Calendar,
  Flag,
} from "lucide-react";
import type { Task } from "../../types";

interface TaskContextMenuProps {
  task: Task;
  position: { x: number; y: number };
  onClose: () => void;
  onMarkComplete?: (taskId: string) => void;
  onDelete?: (taskId: string) => void;
  onEdit?: (task: Task) => void;
  onDuplicate?: (task: Task) => void;
  onCopyLink?: (taskId: string) => void;
  onOpenInNewTab?: (taskId: string) => void;
}

export const TaskContextMenu: React.FC<TaskContextMenuProps> = ({
  task,
  position,
  onClose,
  onMarkComplete,
  onDelete,
  onEdit,
  onDuplicate,
  onCopyLink,
  onOpenInNewTab,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  const handleAction = (action: () => void) => {
    action();
    onClose();
  };

  const menuItems = [
    {
      icon: Check,
      label: task.status === "done" ? "Mark Incomplete" : "Mark Complete",
      onClick: () => onMarkComplete?.(task.id),
      show: true,
      color: "text-success hover:bg-success/10",
    },
    {
      icon: Edit,
      label: "Edit Task",
      onClick: () => onEdit?.(task),
      show: true,
      color: "hover:bg-primary/10",
    },
    {
      icon: Copy,
      label: "Duplicate Task",
      onClick: () => onDuplicate?.(task),
      show: true,
      color: "hover:bg-accent/10",
    },
    {
      icon: LinkIcon,
      label: "Copy Link",
      onClick: () => onCopyLink?.(task.id),
      show: true,
      color: "hover:bg-muted",
    },
    {
      icon: ExternalLink,
      label: "Open Project in New Tab",
      onClick: () => onOpenInNewTab?.(task.projectId),
      show: !!task.projectId, // Show if task has a projectId
      color: "hover:bg-muted",
    },
    {
      icon: Trash2,
      label: "Delete Task",
      onClick: () => onDelete?.(task.id),
      show: true,
      color: "text-error hover:bg-error/10",
      divider: true,
    },
  ];

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Menu */}
      <div
        ref={menuRef}
        className="fixed z-50 min-w-[200px] bg-card border border-border rounded-lg shadow-2xl py-1"
        style={{
          top: `${position.y}px`,
          left: `${position.x}px`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {menuItems
          .filter((item) => item.show)
          .map((item, index) => (
            <div key={index}>
              {item.divider && (
                <div className="my-1 border-t border-border" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleAction(item.onClick);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${item.color}`}
              >
                <item.icon size={16} />
                <span>{item.label}</span>
              </button>
            </div>
          ))}
      </div>
    </>
  );
};
