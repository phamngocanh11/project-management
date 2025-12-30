"use client";

import type React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { WorkspaceCard } from "../components/Workspace/WorkspaceCard";
import { CreateWorkspaceModal } from "../components/Workspace/CreateWorkspaceModal";
import { Plus, Search, AlertCircle } from "lucide-react";
import type { Workspace } from "../types";
import { Protected } from "../components/Auth/Protected";
import { usePermissions } from "../hooks/usePermissions";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useToast } from "../hooks/useToast";
import { ToastContainer } from "../components/Notifications/ToastContainer";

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
      <div className="p-4 sm:p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 md:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">Workspaces</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm sm:text-base">
                {workspaces.length} total workspaces
              </p>
            </div>
            <Protected requirePermission={canCreateWorkspace}>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:bg-primary-light text-background rounded-lg font-medium transition-colors w-full sm:w-auto"
              >
                <Plus size={20} />
                <span>New Workspace</span>
              </button>
            </Protected>
          </div>

          <div className="mb-8">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600 dark:text-gray-400"
                size={20}
              />
              <input
                type="text"
                placeholder="Search workspaces..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all"
              />
            </div>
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
              <button
                onClick={() => refetch()}
                className="px-6 py-3 bg-primary text-background rounded-lg font-medium hover:bg-primary/90 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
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
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    No workspaces found
                  </p>
                  <Protected requirePermission={canCreateWorkspace}>
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="inline-flex items-center gap-2 px-6 py-2 bg-primary hover:bg-primary-light text-background rounded-lg font-medium transition-colors"
                    >
                      <Plus size={20} />
                      Create First Workspace
                    </button>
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
