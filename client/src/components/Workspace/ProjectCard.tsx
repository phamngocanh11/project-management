"use client";

import type React from "react";
import type { Project } from "../../types";
import { Kanban, Users, Trash2, Edit2 } from "lucide-react";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";

interface ProjectCardProps {
  project: Project;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

const statusBadgeClass: Record<string, string> = {
  active: "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400",
  archived:
    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onClick,
  onEdit,
  onDelete,
}) => {
  const { canEditProject, canDeleteProject } = usePermissions();

  const statusKey = project.status ?? "active";
  const badgeClass =
    statusBadgeClass[statusKey] ?? statusBadgeClass.archived;

  return (
    <div
      onClick={onClick}
      className="group flex h-full cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-border dark:bg-card"
    >
      <div className="mb-4 flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 transition-colors group-hover:bg-slate-100/80 dark:bg-muted">
          <Kanban size={24} className="text-slate-600 dark:text-muted-foreground" />
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${badgeClass}`}
          >
            {project.status}
          </span>
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Protected requirePermission={canEditProject}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.();
                }}
                className="rounded p-2 text-primary transition-all hover:bg-primary/10"
                title="Edit project"
                type="button"
              >
                <Edit2 size={18} />
              </button>
            </Protected>
            <Protected requirePermission={canDeleteProject}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.();
                }}
                className="rounded p-2 text-error transition-all hover:bg-error/10"
                title="Delete project"
                type="button"
              >
                <Trash2 size={18} />
              </button>
            </Protected>
          </div>
        </div>
      </div>

      <h3 className="mb-1 line-clamp-1 font-semibold text-slate-900 dark:text-foreground">
        {project.name}
      </h3>
      <p className="mb-0 line-clamp-2 text-sm text-slate-500 dark:text-muted-foreground">
        {project.description || "No description"}
      </p>

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-border dark:text-muted-foreground">
        <div className="flex items-center gap-1">
          <Kanban size={14} />
          <span>{project.tasks?.length ?? 0} tasks</span>
        </div>
        <div className="flex items-center gap-1">
          <Users size={14} />
          <span>{project.members?.length ?? 0} members</span>
        </div>
      </div>
    </div>
  );
};
