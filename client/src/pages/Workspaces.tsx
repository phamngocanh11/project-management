"use client";

import type React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { WorkspaceCard } from "../components/Workspace/WorkspaceCard";
import { CreateWorkspaceModal } from "../components/Workspace/CreateWorkspaceModal";
import { Plus, Search, AlertCircle, X } from "lucide-react";
import type { Workspace } from "../types";
import { Protected } from "../components/Auth/Protected";
import { usePermissions } from "../hooks/usePermissions";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useToast } from "../hooks/useToast";
import { ToastContainer } from "../components/Notifications/ToastContainer";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

export const WorkspacesPage: React.FC = () => {
  const { workspaces, loading, error, refetch, createWorkspace, updateWorkspace, deleteWorkspace } = useWorkspaces();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);
  const { canCreateWorkspace, canEditWorkspace } = usePermissions();
  const navigate = useNavigate();
  const { toasts, success, error: showError, closeToast } = useToast();

  const filteredWorkspaces = workspaces.filter(
    (w) =>
      w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this workspace?")) {
      return;
    }
    try {
      await deleteWorkspace(id);
      success("Workspace deleted", "Workspace has been deleted successfully");
    } catch (err) {
      console.error("Failed to delete workspace:", err);
      showError("Failed to delete workspace", "Please try again");
    }
  };

  const handleCreate = async (workspace: { name: string; description?: string }) => {
    try {
      await createWorkspace(workspace);
      success("Workspace created", `${workspace.name} has been created successfully`);
      setIsCreateModalOpen(false);
      await refetch(); // Refresh the list
    } catch (err: any) {
      console.error("Failed to create workspace:", err);
      const errorMessage = err?.message || "Please try again";
      showError("Failed to create workspace", errorMessage);
    }
  };

  const handleUpdate = async (workspace: { name: string; description?: string }) => {
    if (!editingWorkspace) return;
    try {
      await updateWorkspace(editingWorkspace.id, workspace);
      success("Workspace updated", `${workspace.name} has been updated successfully`);
      setEditingWorkspace(null);
    } catch (err) {
      console.error("Failed to update workspace:", err);
      showError("Failed to update workspace", "Please try again");
    }
  };

  const handleEdit = (workspace: Workspace) => {
    setEditingWorkspace(workspace);
  };

  return (
    <>
      <ToastContainer toasts={toasts} onClose={closeToast} />
      <div className="w-full space-y-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="relative w-full max-w-96 shrink-0">
              <Search
                className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500 dark:text-muted-foreground"
                aria-hidden
              />
              <Input
                type="text"
                placeholder="Search workspaces..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
              {searchTerm.trim().length > 0 && (
                <button
                  type="button"
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md hover:bg-muted"
                  aria-label="Clear search"
                  onClick={() => setSearchTerm("")}
                >
                  <X size={16} className="text-muted-foreground" />
                </button>
              )}
            </div>
            <span className="shrink-0 text-sm text-slate-500 dark:text-muted-foreground">
              {filteredWorkspaces.length} total
            </span>
          </div>
          <Protected requirePermission={canCreateWorkspace}>
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="w-full shrink-0 sm:w-auto"
            >
              <Plus size={20} />
              <span>New Workspace</span>
            </Button>
          </Protected>
        </div>

        {loading ? (
            <div className="text-center py-16">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading workspaces...</p>
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <AlertCircle size={64} className="mx-auto text-error mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2 text-error">Error loading workspaces</h3>
              <p className="text-muted-foreground mb-6">{error}</p>
              <Button
                onClick={() => refetch()}
                type="button"
              >
                Try Again
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredWorkspaces.map((workspace) => (
                  <WorkspaceCard
                    key={workspace.id}
                    workspace={workspace}
                    onClick={() => navigate(`/workspaces/${workspace.id}`)}
                    onEdit={() => handleEdit(workspace)}
                    onDelete={() => handleDelete(workspace.id)}
                  />
                ))}
              </div>

              {filteredWorkspaces.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-muted-foreground mb-4">
                    No workspaces found
                  </p>
                  <Protected requirePermission={canCreateWorkspace}>
                    <Button
                      onClick={() => setIsCreateModalOpen(true)}
                      type="button"
                    >
                      <Plus size={20} />
                      Create First Workspace
                    </Button>
                  </Protected>
                </div>
              )}
            </>
          )}
      </div>

      {/* Create Workspace Modal */}
      <CreateWorkspaceModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreate}
      />

      {/* Edit Workspace Modal */}
      {editingWorkspace && (
        <CreateWorkspaceModal
          isOpen={!!editingWorkspace}
          onClose={() => setEditingWorkspace(null)}
          onCreate={handleUpdate}
          initialData={{
            name: editingWorkspace.name,
            description: editingWorkspace.description,
          }}
        />
      )}
    </>
  );
};
