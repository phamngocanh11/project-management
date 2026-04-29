"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import type { Workspace } from "../../types";
import { Users, FolderOpen, Trash2, Edit2, MoreVertical } from "lucide-react";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { useAuth } from "../../hooks/useAuth";
import { cn } from "../../lib/utils";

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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isOwner =
    user &&
    (workspace.owner?.id === user.id ||
      workspace.members?.some(
        (m) => m && m.userId === user.id && m.workspaceRole === "workspace-owner"
      ));

  const canDeleteThisWorkspace = () => Boolean(canDeleteWorkspace() || isOwner);
  const showOptionsMenu = canEditWorkspace() || canDeleteThisWorkspace();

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

  return (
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
        "group flex h-full cursor-pointer flex-col rounded-xl border border-border bg-card p-5 shadow-sm transition-all",
        "hover:border-primary/50 hover:shadow-md"
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 transition-colors dark:bg-blue-950/40 dark:text-blue-400">
          <FolderOpen className="h-5 w-5" aria-hidden />
        </div>
        {showOptionsMenu ? (
          <div
            ref={menuRef}
            className="relative shrink-0"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Workspace options"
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
                <Protected requirePermission={canEditWorkspace}>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onEdit?.();
                    }}
                  >
                    <Edit2 className="h-4 w-4 shrink-0" aria-hidden />
                    Edit
                  </button>
                </Protected>
                <Protected requirePermission={canDeleteThisWorkspace}>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-muted dark:text-red-400"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onDelete?.();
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

      <div className="flex min-h-0 flex-1 flex-col">
        <h3 className="mb-1 line-clamp-1 font-semibold">{workspace.name}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {workspace.description?.trim() ? workspace.description : "No description"}
        </p>
      </div>

      <div className="mt-auto flex items-center gap-4 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-muted-foreground">
        <div className="flex items-center gap-1">
          <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{workspace.projects?.length ?? 0} projects</span>
        </div>
        <div className="flex items-center gap-1">
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{workspace.members?.length ?? 0} members</span>
        </div>
      </div>
    </div>
  );
};
