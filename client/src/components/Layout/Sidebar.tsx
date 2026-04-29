"use client";

import type React from "react";
import { useState, useEffect } from "react";
import {
  Menu,
  X,
  BarChart3,
  LayoutDashboard,
  FolderKanban,
  User,
  ChevronDown,
  ChevronRight,
  Calendar,
  FolderOpen,
  Layers,
  PanelLeftClose,
  PanelLeft,
  Plus,
  FileText,
} from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useWorkspaces } from "../../hooks/useWorkspaces";
import { normalizeMongoId } from "../../utils/idUtils";
import { cn } from "../../lib/utils";
import type { Project } from "../../types";
import brandLogo from "@/assets/images/1.png";

const SIDEBAR_COLLAPSED_KEY = "taskflow-sidebar-collapsed";

export const Sidebar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [spacesExpanded, setSpacesExpanded] = useState(true);
  const [expandedProjectIds, setExpandedProjectIds] = useState<
    Record<string, boolean>
  >({});
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaces, loading: wsLoading } = useWorkspaces();

  useEffect(() => {
    try {
      const v = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      if (v === "1") setCollapsed(true);
    } catch {
      /* ignore */
    }
  }, []);

  const setCollapsedPersist = (next: boolean) => {
    setCollapsed(next);
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  const path = location.pathname;
  const isDashboard = path === "/dashboard";
  const isMyTasks = path === "/my-tasks";
  const isCreatedByMe = path === "/created-by-me";
  const isProjects =
    path === "/projects" || path.startsWith("/projects/");
  const isAnalytics = path === "/analytics";
  const isCalendar =
    path === "/my-tasks" &&
    new URLSearchParams(location.search).get("view") === "calendar";

  const navClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-xl text-sm font-medium transition-all",
      collapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5",
      active
        ? "bg-indigo-50 text-indigo-700 shadow-sm dark:bg-indigo-500/10 dark:text-indigo-400 dark:shadow-none"
        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/50"
    );

  const navLabel = (text: string) =>
    collapsed ? (
      <span className="sr-only">{text}</span>
    ) : (
      <span>{text}</span>
    );

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed left-3 top-3 z-50 rounded-xl p-2.5 text-white shadow-lg transition-all duration-300 gradient-primary hover:shadow-xl md:hidden"
        aria-label={isOpen ? "Close menu" : "Open menu"}
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <div
        className={cn(
          "fixed md:relative top-0 left-0 z-40 flex h-screen shrink-0 transform flex-col border-r border-slate-200 bg-white shadow-xl backdrop-blur-xl transition-all duration-300 dark:border-slate-800 dark:bg-slate-950",
          collapsed ? "w-[72px]" : "w-72",
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* Header: fixed h-16 — aligns with main app Header baseline */}
        <div className="relative flex h-16 shrink-0 items-center border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950">
          <Link
            to="/dashboard"
            className={cn(
              "flex min-w-0 items-center gap-3 pr-9",
              collapsed ? "justify-center pr-0" : "flex-1"
            )}
            onClick={() => setIsOpen(false)}
            title="Task Flow — Dashboard"
          >
            <img
              src={brandLogo}
              alt="Task Flow"
              className={cn(
                "shrink-0 object-contain object-left",
                collapsed ? "h-9 w-9" : "h-9 w-auto max-w-[min(100%,200px)]"
              )}
            />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsedPersist(!collapsed)}
            className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-800 md:flex dark:border-slate-600 dark:bg-card dark:text-slate-400 dark:hover:bg-muted"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeft size={14} /> : <PanelLeftClose size={14} />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <Link
            to="/dashboard"
            className={navClass(isDashboard)}
            onClick={() => setIsOpen(false)}
            title="Dashboard"
          >
            <LayoutDashboard size={20} className="shrink-0" />
            {navLabel("Dashboard")}
          </Link>

          <Link
            to="/my-tasks"
            className={navClass(isMyTasks && !isCalendar)}
            onClick={() => setIsOpen(false)}
            title="My Tasks"
          >
            <User size={20} className="shrink-0" />
            {navLabel("My Tasks")}
          </Link>

          <Link
            to="/created-by-me"
            className={navClass(isCreatedByMe)}
            onClick={() => setIsOpen(false)}
            title="Created By Me"
          >
            <FileText size={20} className="shrink-0" />
            {navLabel("Created By Me")}
          </Link>

          <Link
            to="/projects"
            className={navClass(isProjects)}
            onClick={() => setIsOpen(false)}
            title="Projects"
          >
            <FolderKanban size={20} className="shrink-0" />
            {navLabel("Projects")}
          </Link>

          <Link
            to="/my-tasks?view=calendar"
            className={navClass(!!isCalendar)}
            onClick={() => setIsOpen(false)}
            title="Calendar"
          >
            <Calendar size={20} className="shrink-0" />
            {navLabel("Calendar")}
          </Link>

          <div className="my-2 h-px bg-border/60" />

          <Link
            to="/analytics"
            className={navClass(isAnalytics)}
            onClick={() => setIsOpen(false)}
            title="Analytics"
          >
            <BarChart3 size={20} className="shrink-0" />
            {navLabel("Analytics")}
          </Link>

          {/* Workspaces tree */}
          <div className="pt-3 mt-1 border-t border-sidebar-border">
            <div
              className={cn(
                "flex items-center gap-2 mb-2",
                collapsed && "flex-col"
              )}
            >
              <button
                type="button"
                onClick={() => setSpacesExpanded(!spacesExpanded)}
                className={cn(
                  "flex flex-1 items-center justify-between gap-2 px-1 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground min-w-0",
                  collapsed && "justify-center px-0"
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  {!collapsed && <span className="truncate">Workspaces</span>}
                </span>
                {!collapsed && (
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform shrink-0",
                      spacesExpanded && "rotate-180"
                    )}
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate("/workspaces");
                  setIsOpen(false);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                title="New workspace"
                aria-label="New workspace"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {spacesExpanded && !collapsed && (
              <div className="space-y-3 mt-1">
                {wsLoading ? (
                  <p className="text-xs text-muted-foreground px-1 py-2">Loading…</p>
                ) : workspaces.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-1 py-2">
                    No workspaces yet
                  </p>
                ) : (
                  workspaces.map((ws) => {
                    const wsId = normalizeMongoId(ws.id) ?? ws.id;
                    const allProjects = (ws.projects ?? []).filter(
                      Boolean
                    ) as Project[];
                    const rootProjects = allProjects.filter((p) => !p.parentId);
                    const childProjects = (parentId: string) =>
                      allProjects.filter(
                        (p) =>
                          String(p.parentId ?? "") === String(parentId)
                      );

                    return (
                      <div
                        key={ws.id}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/80 p-2 dark:border-slate-800/60 dark:bg-slate-900/40"
                      >
                        <Link
                          to={`/workspaces/${wsId}`}
                          className="flex items-center gap-2 px-1 py-1 text-sm font-medium text-foreground hover:text-primary"
                          onClick={() => setIsOpen(false)}
                        >
                          <FolderOpen className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate">{ws.name}</span>
                        </Link>
                        {rootProjects.length > 0 ? (
                          <ul className="mt-1.5 space-y-1 pl-0.5">
                            {rootProjects.slice(0, 12).map((p) => {
                              const pid = normalizeMongoId(p.id) ?? p.id;
                              const children = childProjects(p.id);
                              const expanded = Boolean(
                                expandedProjectIds[p.id]
                              );
                              return (
                                <li key={p.id} className="min-w-0">
                                  <div className="flex min-w-0 items-start gap-0.5">
                                    {children.length > 0 ? (
                                      <button
                                        type="button"
                                        className="mt-0.5 shrink-0 rounded p-0.5 text-muted-foreground hover:bg-muted"
                                        aria-expanded={expanded}
                                        aria-label={
                                          expanded
                                            ? "Collapse sub-projects"
                                            : "Expand sub-projects"
                                        }
                                        onClick={(e) => {
                                          e.preventDefault();
                                          setExpandedProjectIds((prev) => ({
                                            ...prev,
                                            [p.id]: !prev[p.id],
                                          }));
                                        }}
                                      >
                                        <ChevronRight
                                          className={cn(
                                            "h-3.5 w-3.5 transition-transform",
                                            expanded && "rotate-90"
                                          )}
                                        />
                                      </button>
                                    ) : (
                                      <span
                                        className="inline-block w-5 shrink-0"
                                        aria-hidden
                                      />
                                    )}
                                    <Link
                                      to={`/projects/${pid}`}
                                      className="min-w-0 flex-1 truncate py-0.5 text-sm font-semibold text-foreground hover:text-primary"
                                      onClick={() => setIsOpen(false)}
                                      title={p.name}
                                    >
                                      {p.name}
                                    </Link>
                                  </div>
                                  {expanded && children.length > 0 && (
                                    <ul className="ml-5 mt-0.5 space-y-0.5 border-l border-border/50 pl-2">
                                      {children.map((child) => {
                                        const cid =
                                          normalizeMongoId(child.id) ??
                                          child.id;
                                        return (
                                          <li key={child.id} className="min-w-0">
                                            <Link
                                              to={`/projects/${cid}`}
                                              className="block truncate py-0.5 text-xs font-normal text-slate-500 hover:text-foreground dark:text-slate-400"
                                              onClick={() => setIsOpen(false)}
                                              title={child.name}
                                            >
                                              {child.name}
                                            </Link>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="text-[11px] text-muted-foreground pl-6 pt-1">
                            No projects
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </nav>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm md:hidden z-30"
          onClick={() => setIsOpen(false)}
          aria-hidden
        />
      )}
    </>
  );
};
