"use client";

import type React from "react";
import type { Workspace } from "../../types";
import { Users, FolderOpen, Trash2, Edit2 } from "lucide-react";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { useAuth } from "../../hooks/useAuth";

interface WorkspaceCardProps {
  workspace: Workspace;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const WorkspaceCard: React.FC<WorkspaceCardProps> = ({
  workspace,
  onClick,
  onEdit,
  onDelete,
}) => {
  const { user } = useAuth();
  const { canEditWorkspace, canDeleteWorkspace } = usePermissions();
  
  // Check if user is workspace owner
  const isOwner = user && (workspace.owner?.id === user.id || 
    workspace.members?.some(m => m && m.userId === user.id && m.workspaceRole === "workspace-owner"));
  
  // Check if user can delete this specific workspace
  const canDeleteThisWorkspace = () => Boolean(canDeleteWorkspace() || isOwner);

  return (
    <div
      onClick={onClick}
      className="p-6 bg-surface border border-border rounded-lg hover:border-primary hover:shadow-lg transition-all cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center group-hover:bg-primary/20 transition-colors">
          <FolderOpen size={24} className="text-primary" />
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Protected requirePermission={canEditWorkspace}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.();
              }}
              className="p-2 hover:bg-primary/10 text-primary rounded transition-all"
              title="Edit workspace"
            >
              <Edit2 size={18} />
            </button>
          </Protected>
          <Protected requirePermission={canDeleteThisWorkspace}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
              className="p-2 hover:bg-error/10 text-error rounded transition-all"
              title="Delete workspace"
          >
            <Trash2 size={18} />
          </button>
        </Protected>
        </div>
      </div>

      <h3 className="font-semibold mb-1 line-clamp-1">{workspace.name}</h3>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
        {workspace.description || "No description"}
      </p>

      <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-1">
          <FolderOpen size={16} />
          <span>{workspace.projects?.length || 0} projects</span>
        </div>
        <div className="flex items-center gap-1">
          <Users size={16} />
          <span>{workspace.members?.length || 0} members</span>
        </div>
      </div>
    </div>
  );
};
