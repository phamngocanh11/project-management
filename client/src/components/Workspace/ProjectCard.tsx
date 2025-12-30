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

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onClick,
  onEdit,
  onDelete,
}) => {
  const { canEditProject, canDeleteProject } = usePermissions();

  const statusColors = {
    active: "bg-success/10 text-success",
    archived: "bg-gray-500/10 text-gray-600 dark:text-gray-400",
  };

  return (
    <div
      onClick={onClick}
      className="p-6 bg-surface border border-border rounded-lg hover:border-accent hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center group-hover:bg-accent/20 transition-colors">
          <Kanban size={24} className="text-accent" />
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              statusColors[project.status]
            }`}
          >
            {project.status}
          </span>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Protected requirePermission={canEditProject}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.();
                }}
                className="p-2 hover:bg-primary/10 text-primary rounded transition-all"
                title="Edit project"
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
                className="p-2 hover:bg-error/10 text-error rounded transition-all"
                title="Delete project"
            >
              <Trash2 size={18} />
            </button>
          </Protected>
          </div>
        </div>
      </div>

      <h3 className="font-semibold mb-1 line-clamp-1">{project.name}</h3>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
        {project.description || "No description"}
      </p>

      <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-1">
          <Kanban size={16} />
          <span>{project.tasks?.length || 0} tasks</span>
        </div>
        <div className="flex items-center gap-1">
          <Users size={16} />
          <span>{project.members?.length || 0} members</span>
        </div>
      </div>
    </div>
  );
};
