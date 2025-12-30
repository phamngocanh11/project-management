"use client";

import type React from "react";
import { useState, useEffect } from "react";
import type { Project } from "../../types";
import { Kanban, Users, Trash2, Edit2, ChevronDown, ChevronRight, FolderTree } from "lucide-react";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { projectAPI } from "../../api/workspaces";
interface AccordionProjectCardProps {
  project: Project;
  onClick?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  level?: number; // Track nesting level for styling
}

export const AccordionProjectCard: React.FC<AccordionProjectCardProps> = ({
  project,
  onClick,
  onEdit,
  onDelete,
  level = 0, // Default to root level
}) => {
  const { canEditProject, canDeleteProject } = usePermissions();
  const [isExpanded, setIsExpanded] = useState(false);
  const [subProjects, setSubProjects] = useState<Project[]>([]);
  const [loadingSubProjects, setLoadingSubProjects] = useState(false);

  // Fetch sub-projects when expanded
  useEffect(() => {
    if (isExpanded && subProjects.length === 0) {
      const fetchSubProjects = async () => {
        try {
          setLoadingSubProjects(true);
          const data = await projectAPI.getSubProjects(project.id);
          setSubProjects(data);
        } catch (err) {
          console.error("Failed to fetch sub-projects:", err);
        } finally {
          setLoadingSubProjects(false);
        }
      };
      fetchSubProjects();
    }
  }, [isExpanded, project.id, subProjects.length]);

  const statusColors = {
    active: "bg-success/10 text-success",
    archived: "bg-gray-500/10 text-gray-600 dark:text-gray-400",
  };

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  // Adjust styling based on nesting level
  const cardPadding = level === 0 ? "p-6" : level === 1 ? "p-4" : "p-3";
  const titleSize = level === 0 ? "text-lg" : level === 1 ? "text-base" : "text-sm";
  const iconSize = level === 0 ? 24 : level === 1 ? 20 : 18;
  const cardBorder = level === 0 ? "border-2" : "border";
  const cardBg = level === 0 ? "bg-surface" : level === 1 ? "bg-surface/80" : "bg-surface/60";

  return (
    <div className={level === 0 ? "mb-4" : "mb-2"}>
      {/* Project Card */}
      <div className={`${cardPadding} ${cardBg} ${cardBorder} border-border rounded-lg hover:border-primary/50 hover:shadow-lg transition-all group`}>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {/* Expand/Collapse Button */}
            <button
              onClick={handleToggleExpand}
              className="expand-button flex-shrink-0 p-2 hover:bg-muted rounded-lg transition-colors"
              aria-label={isExpanded ? "Collapse" : "Expand"}
              title={isExpanded ? "Hide sub-projects" : "Show sub-projects"}
            >
              {isExpanded ? (
                <ChevronDown size={20} className="text-muted-foreground" />
              ) : (
                <ChevronRight size={20} className="text-muted-foreground" />
              )}
            </button>

            <div className={`${level === 0 ? 'w-12 h-12' : level === 1 ? 'w-10 h-10' : 'w-8 h-8'} bg-accent/10 rounded-lg flex items-center justify-center group-hover:bg-accent/20 transition-colors flex-shrink-0`}>
              <Kanban size={iconSize} className="text-accent" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <h3 className={`font-semibold ${titleSize} line-clamp-1`}>{project.name}</h3>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                    statusColors[project.status]
                  }`}
                >
                  {project.status}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                {project.description || "No description"}
              </p>
              <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <Kanban size={16} />
                  <span>{project.tasks?.length || 0} tasks</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users size={16} />
                  <span>{project.members?.length || 0} members</span>
                </div>
                {subProjects.length > 0 && (
                  <div className="flex items-center gap-1 text-primary font-medium">
                    <FolderTree size={16} />
                    <span>{subProjects.length} sub-projects</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 action-buttons flex-shrink-0">
            <button
              onClick={onClick}
              className="px-4 py-2 bg-primary/10 hover:bg-primary text-primary hover:text-background rounded-lg transition-all font-medium text-sm"
              title="View project details"
            >
              View Project
            </button>
            <Protected requirePermission={canEditProject}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.();
                }}
                className="p-2 hover:bg-primary/10 text-primary rounded-lg transition-all"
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
                className="p-2 hover:bg-error/10 text-error rounded-lg transition-all"
                title="Delete project"
              >
                <Trash2 size={18} />
              </button>
            </Protected>
          </div>
        </div>
      </div>

      {/* Sub-projects Section (Collapsible) */}
      {isExpanded && (
        <div className="ml-8 mt-2 relative">
          {/* Vertical Line Connector */}
          <div className="absolute left-2 top-0 bottom-4 w-px bg-border/50"></div>
          
          <div className="pl-4 space-y-2">
            {loadingSubProjects ? (
              <div className="py-4 text-center text-sm text-muted-foreground">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading sub-projects...
              </div>
            ) : subProjects.length > 0 ? (
              <>
                {subProjects.map((subProject) => (
                  <div key={subProject.id} className="relative">
                    {/* Horizontal connector line */}
                    <div className="absolute left-2 top-6 w-4 h-px bg-border/50"></div>
                    
                    {/* Recursive sub-project - can have its own children */}
                    <AccordionProjectCard
                      project={subProject}
                      level={level + 1}
                      onClick={() => {
                        // Navigate to sub-project detail
                        window.location.href = `/projects/${subProject.id}`;
                      }}
                      onEdit={onEdit}
                      onDelete={() => {
                        setSubProjects((prev) => prev.filter((p) => p.id !== subProject.id));
                      }}
                    />
                  </div>
                ))}
              </>
            ) : (
              <div className="ml-6 py-3 px-4 text-center text-sm text-muted-foreground bg-muted/20 rounded-lg border border-dashed border-border">
                <FolderTree size={16} className="inline-block mr-2 opacity-50" />
                No sub-projects
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

