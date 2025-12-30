import type React from "react";
import { FolderTree, Users, LayoutGrid, Trash2, MoreVertical } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Project } from "../../types";

interface SubProjectCardProps {
  project: Project;
  onDelete: (id: string) => void;
  canDelete?: boolean;
}

export const SubProjectCard: React.FC<SubProjectCardProps> = ({
  project,
  onDelete,
  canDelete = false,
}) => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete sub-project "${project.name}"?`)) {
      onDelete(project.id);
    }
  };

  return (
    <div className="relative">
      {/* Horizontal Line Connector */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-0.5 bg-border -ml-6"></div>
      
      <div
        onClick={() => navigate(`/projects/${project.id}`)}
        className="p-4 bg-gray-50 dark:bg-gray-800/50 border border-border/50 rounded-lg hover:border-primary/30 transition-all cursor-pointer group hover:shadow-md relative scale-95"
      >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-8 h-8 bg-primary/10 dark:bg-primary/20 rounded-lg flex items-center justify-center flex-shrink-0">
            <FolderTree size={16} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm group-hover:text-primary transition-colors truncate">
              {project.name}
            </h3>
            <span
              className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 ${
                project.status === "active"
                  ? "bg-success/10 text-success"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {project.status}
            </span>
          </div>
        </div>

        {canDelete && (
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-1.5 hover:bg-muted rounded transition-colors opacity-0 group-hover:opacity-100"
            >
              <MoreVertical size={16} />
            </button>

            {showMenu && (
              <div className="absolute right-0 mt-1 w-32 bg-card border border-border rounded-lg shadow-xl z-10">
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error hover:bg-error/10 rounded-lg transition-colors"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {project.description && (
        <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
          {project.description}
        </p>
      )}

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-muted-foreground">
          <LayoutGrid size={14} />
          <span>{project.tasks?.length || 0} tasks</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Users size={14} />
          <span>{project.members?.length || 0} members</span>
        </div>
      </div>
      </div>
    </div>
  );
};
