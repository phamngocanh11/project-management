"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Project } from "../../types";
import {
  Kanban,
  Users,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronRight,
  MoreVertical,
  ArrowRight,
} from "lucide-react";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { projectAPI } from "../../api/workspaces";
import { cn } from "../../lib/utils";

interface AccordionProjectCardProps {
  project: Project;
  allProjects?: Project[];
  onClick?: () => void;
  onEditProject?: (project: Project) => void;
  onDeleteProject?: (projectId: string) => void;
  level?: number;
}

export const AccordionProjectCard: React.FC<AccordionProjectCardProps> = ({
  project,
  allProjects,
  onClick,
  onEditProject,
  onDeleteProject,
  level = 0,
}) => {
  const navigate = useNavigate();
  const { canEditProject, canDeleteProject } = usePermissions();
  const [isExpanded, setIsExpanded] = useState(false);
  const [fetchedSubProjects, setFetchedSubProjects] = useState<Project[]>([]);
  const [loadingSubProjects, setLoadingSubProjects] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isNested = level > 0;

  const derivedChildren = useMemo(() => {
    if (allProjects === undefined) return null;
    return allProjects.filter((p) => p.parentId === project.id);
  }, [allProjects, project.id]);

  const childCount =
    derivedChildren !== null
      ? derivedChildren.length
      : fetchedSubProjects.length;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  useEffect(() => {
    if (!isExpanded || allProjects !== undefined) return;
    if (fetchedSubProjects.length > 0) return;

    const fetchSubProjects = async () => {
      try {
        setLoadingSubProjects(true);
        const data = await projectAPI.getSubProjects(project.id);
        setFetchedSubProjects(data);
      } catch (err) {
        console.error("Failed to fetch sub-projects:", err);
      } finally {
        setLoadingSubProjects(false);
      }
    };

    fetchSubProjects();
  }, [isExpanded, allProjects, project.id, fetchedSubProjects.length]);

  const subProjectsToRender =
    derivedChildren !== null ? derivedChildren : fetchedSubProjects;

  const showMenu = canEditProject() || canDeleteProject();

  const titleSize = isNested ? "text-sm" : "text-base";
  const iconBox = isNested
    ? "h-8 w-8 rounded-md"
    : "h-10 w-10 rounded-lg";
  const bodyPadding = isNested ? "p-3" : "p-5";
  const iconSize = isNested ? "h-4 w-4" : "h-5 w-5";

  const cardShell = (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick?.();
          }
        }}
        className={cn(
          "group flex cursor-pointer",
          bodyPadding,
          !isNested && "hover:bg-slate-50/50 dark:hover:bg-muted/20"
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
            iconBox
          )}
        >
          <Kanban className={iconSize} aria-hidden />
        </div>

        <div className="min-w-0 flex-1 pl-3 sm:pl-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={cn(
                    "font-semibold leading-snug text-slate-900 line-clamp-1 dark:text-foreground",
                    titleSize
                  )}
                >
                  {project.name}
                </h3>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
                    project.status === "active"
                      ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  )}
                >
                  {project.status}
                </span>
              </div>
              <p
                className={cn(
                  "mt-1 line-clamp-2 text-muted-foreground",
                  isNested ? "text-xs" : "text-sm"
                )}
              >
                {project.description || "No description"}
              </p>
              <div
                className={cn(
                  "mt-2 flex flex-wrap items-center gap-3 text-slate-500 dark:text-muted-foreground",
                  isNested ? "text-[11px] font-medium" : "text-xs font-medium"
                )}
              >
                <div className="flex items-center gap-1">
                  <Kanban className="h-3 w-3" aria-hidden />
                  <span>{project.tasks?.length ?? 0} tasks</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3" aria-hidden />
                  <span>{project.members?.length ?? 0} members</span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <ArrowRight
                className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-60"
                aria-hidden
              />
              {showMenu ? (
                <div
                  ref={menuRef}
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    aria-label="Project options"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen((o) => !o);
                    }}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {menuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-30 mt-1 min-w-[148px] overflow-hidden rounded-lg border border-border bg-card py-1 shadow-lg"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Protected requirePermission={canEditProject}>
                        <button
                          type="button"
                          role="menuitem"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpen(false);
                            onEditProject?.(project);
                          }}
                        >
                          <Edit2 className="h-4 w-4 shrink-0" aria-hidden />
                          Edit
                        </button>
                      </Protected>
                      <Protected requirePermission={canDeleteProject}>
                        <button
                          type="button"
                          role="menuitem"
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-muted dark:text-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpen(false);
                            onDeleteProject?.(project.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 shrink-0" aria-hidden />
                          Delete
                        </button>
                      </Protected>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {childCount > 0 && (
        <>
          <button
            type="button"
            className={cn(
              "flex w-full items-center gap-2 border-t border-slate-100 px-5 py-2.5 text-left text-xs font-medium transition-colors",
              "bg-slate-50/30 text-slate-500 hover:bg-slate-50 hover:text-blue-600 dark:border-slate-800 dark:bg-slate-900/20 dark:text-slate-400 dark:hover:bg-slate-900/40 dark:hover:text-blue-400",
              isNested && "px-3 py-2"
            )}
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            aria-expanded={isExpanded}
          >
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
            )}
            <span>
              {isExpanded ? "Hide" : "Show"} {childCount} sub-project
              {childCount === 1 ? "" : "s"}
            </span>
          </button>

          {isExpanded && (
            <div
              className={cn(
                "border-t border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950/30",
                isNested ? "px-2 pb-2 pt-0" : "px-4 pb-4 pt-1"
              )}
            >
              {loadingSubProjects && derivedChildren === null ? (
                <div className="py-4 text-center text-sm text-muted-foreground">
                  <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  Loading sub-projects...
                </div>
              ) : subProjectsToRender.length > 0 ? (
                <div
                  className={cn(
                    "relative space-y-2 border-l border-slate-200/90 pl-5 dark:border-slate-700",
                    isNested ? "ml-3 pl-4" : "ml-6 pl-6"
                  )}
                >
                  {subProjectsToRender.map((subProject) => (
                    <AccordionProjectCard
                      key={subProject.id}
                      project={subProject}
                      allProjects={allProjects}
                      level={level + 1}
                      onClick={() => navigate(`/projects/${subProject.id}`)}
                      onEditProject={onEditProject}
                      onDeleteProject={onDeleteProject}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border/60 bg-white/50 px-3 py-3 text-center text-xs text-muted-foreground dark:bg-background/50">
                  No sub-projects
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );

  return (
    <div className={cn(!isNested ? "mb-4" : "mb-2 last:mb-0")}>
      <div
        className={cn(
          "overflow-hidden bg-white dark:bg-card",
          !isNested &&
            "rounded-xl border border-slate-200 shadow-sm transition-all hover:border-slate-300 hover:shadow-md dark:border-border dark:hover:border-border",
          isNested &&
            "rounded-lg border border-slate-100 shadow-none dark:border-slate-800"
        )}
      >
        {cardShell}
      </div>
    </div>
  );
};
