"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { AccordionProjectCard } from "../components/Workspace/AccordionProjectCard";
import { CreateProjectModal } from "../components/Project/CreateProjectModal";
import { CreateWorkspaceModal } from "../components/Workspace/CreateWorkspaceModal";
import { Breadcrumb } from "../components/ui/Breadcrumb";
import { Button } from "../components/ui/button";
import {
  Plus,
  Users,
  FolderKanban,
  Trash2,
  AlertCircle,
  MoreVertical,
  Edit2,
} from "lucide-react";
import type { Workspace, Project } from "../types";
import { Protected } from "../components/Auth/Protected";
import { usePermissions } from "../hooks/usePermissions";
import { useAuth } from "../hooks/useAuth";
import { RoleBadge } from "../components/ui/RoleBadge";
import { useWorkspace } from "../hooks/useWorkspaces";
import { projectAPI, workspaceAPI } from "../api/workspaces";
import { useToast } from "../hooks/useToast";
import { ToastContainer } from "../components/Notifications/ToastContainer";
import { InviteMemberModal } from "../components/Project/InviteMemberModal";

type TabType = "projects" | "members";

export const WorkspaceDetailPage: React.FC = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Early return if no workspaceId
  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle size={48} className="mx-auto text-error mb-4" />
          <h2 className="text-xl font-semibold mb-2">Workspace not found</h2>
          <p className="text-muted-foreground mb-4">Invalid workspace ID</p>
          <button
            onClick={() => navigate("/workspaces")}
            className="px-4 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-colors"
          >
            Back to Workspaces
          </button>
        </div>
      </div>
    );
  }

  const { user } = useAuth();

  // Store current user ID to prevent it from changing during render
  const currentUserId = user?.id;

  const {
    workspace,
    loading: workspaceLoading,
    error: workspaceError,
    refetch: refetchWorkspace,
  } = useWorkspace(workspaceId);

  // Get permissions based on workspace's userRole (context-aware)
  // Must be after workspace is fetched
  const {
    canEditWorkspace,
    canDeleteWorkspace,
    canCreateProject,
    canInviteWorkspaceMembers,
    canRemoveWorkspaceMembers,
    canDeleteProject,
  } = usePermissions(workspace?.userRole);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const t = searchParams.get("tab");
    if (t === "members") return "members";
    if (t === "projects") return "projects";
    return "projects";
  });
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] =
    useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isInviteMemberModalOpen, setIsInviteMemberModalOpen] = useState(false);
  const [isEditWorkspaceModalOpen, setIsEditWorkspaceModalOpen] =
    useState(false);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);
  const { toasts, success, error: showError, closeToast } = useToast();

  useEffect(() => {
    if (!workspaceMenuOpen) return;
    const close = (e: MouseEvent) => {
      if (
        workspaceMenuRef.current &&
        !workspaceMenuRef.current.contains(e.target as Node)
      ) {
        setWorkspaceMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [workspaceMenuOpen]);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "members") setActiveTab("members");
    else if (t === "projects") setActiveTab("projects");
  }, [workspaceId, searchParams]);

  // Check if current user is workspace owner
  // workspace.owner is an object with id property
  const isWorkspaceOwner =
    workspace &&
    currentUserId &&
    workspace.owner &&
    workspace.owner.id === currentUserId;
  const currentUserMember = workspace?.members?.find(
    (m) => m.userId === currentUserId || m.user?.id === currentUserId,
  );
  const isWorkspaceManager =
    currentUserMember?.workspaceRole === "workspace-manager" ||
    currentUserMember?.workspaceRole === "workspace-owner";

  // Permissions based on OWNER vs MEMBER
  // OWNER: can view, invite, remove others, delete workspace
  // MEMBER: can view, leave workspace (remove self)
  const canViewMembers = true; // Everyone can view members
  const canInviteNewMembers = isWorkspaceOwner; // Only OWNER can invite
  const canRemoveOtherMembers = isWorkspaceOwner; // Only OWNER can remove others
  const canLeaveWorkspace = !!currentUserMember && !isWorkspaceOwner; // MEMBER can leave, but OWNER must transfer ownership first
  const canDeleteWorkspacePermission = isWorkspaceOwner; // Only OWNER can delete workspace

  // Fetch projects
  useEffect(() => {
    if (!workspaceId) return;

    const fetchProjects = async () => {
      try {
        setProjectsLoading(true);
        const data = await projectAPI.getByWorkspace(workspaceId);
        setProjects(data);
      } catch (err) {
        console.error("Failed to fetch projects:", err);
        showError("Failed to fetch projects", "Please try again");
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
  }, [workspaceId]);

  const handleDeleteProject = async (projectId: string) => {
    if (!window.confirm("Are you sure you want to delete this project?")) {
      return;
    }
    try {
      await projectAPI.delete(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      success("Project deleted", "Project has been deleted successfully");
    } catch (err) {
      console.error("Failed to delete project:", err);
      showError("Failed to delete project", "Please try again");
    }
  };

  const handleCreateProject = async (
    newProject: Omit<Project, "id" | "createdAt" | "members" | "tasks">,
  ) => {
    if (!workspaceId) return;
    try {
      const created = await projectAPI.create({
        name: newProject.name,
        description: newProject.description,
        workspaceId: workspaceId,
      });
      setProjects((prev) => [created, ...prev]);
      success(
        "Project created",
        `${newProject.name} has been created successfully`,
      );
      setIsCreateProjectModalOpen(false);
    } catch (err: any) {
      console.error("Failed to create project:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      showError("Failed to create project", errorMessage);
    }
  };

  const handleUpdateProject = async (
    project: Omit<Project, "id" | "createdAt" | "members" | "tasks">,
  ) => {
    if (!editingProject) return;
    try {
      const updated = await projectAPI.update(editingProject.id, {
        name: project.name,
        description: project.description,
      });
      setProjects((prev) =>
        prev.map((p) => (p.id === editingProject.id ? updated : p)),
      );
      success(
        "Project updated",
        `${project.name} has been updated successfully`,
      );
      setEditingProject(null);
    } catch (err: any) {
      console.error("Failed to update project:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      showError("Failed to update project", errorMessage);
    }
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
  };

  const handleUpdateWorkspace = async (data: {
    name: string;
    description?: string;
  }) => {
    if (!workspaceId) return;
    try {
      await workspaceAPI.update(workspaceId, data);
      await refetchWorkspace();
      success(
        "Workspace updated",
        `${data.name} has been updated successfully`,
      );
      setIsEditWorkspaceModalOpen(false);
    } catch (err: unknown) {
      console.error("Failed to update workspace:", err);
      const ax = err as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      const errorMessage =
        ax?.response?.data?.error || ax?.message || "Please try again";
      showError("Failed to update workspace", errorMessage);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!workspaceId) return;
    if (!canDeleteWorkspacePermission) {
      showError(
        "Permission denied",
        "Only workspace owner can delete workspace",
      );
      return;
    }
    if (
      !window.confirm(
        "Are you sure you want to delete this workspace? This action cannot be undone.",
      )
    ) {
      return;
    }
    try {
      await workspaceAPI.delete(workspaceId);
      success("Workspace deleted", "Workspace has been deleted successfully");
      navigate("/workspaces");
    } catch (err: any) {
      console.error("Failed to delete workspace:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      showError("Failed to delete workspace", errorMessage);
    }
  };

  const handleInviteMember = async (userId: string, role: string) => {
    if (!workspaceId) return;
    try {
      await workspaceAPI.addMember(workspaceId, {
        userId,
        role: role, // Send role directly, backend will handle it
      });
      await refetchWorkspace();
      success("Member invited", "Member has been added successfully");
      setIsInviteMemberModalOpen(false);
    } catch (err: any) {
      console.error("Failed to invite member:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      showError("Failed to invite member", errorMessage);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!workspaceId) return;
    if (!window.confirm("Remove this member from workspace?")) return;
    try {
      await workspaceAPI.removeMember(workspaceId, userId);
      await refetchWorkspace();
      success("Member removed", "Member has been removed successfully");
    } catch (err: any) {
      console.error("Failed to remove member:", err);
      const errorMessage =
        err?.response?.data?.error || err?.message || "Please try again";
      showError("Failed to remove member", errorMessage);
    }
  };

  if (workspaceLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (workspaceError || !workspace) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertCircle
            size={64}
            className="mx-auto text-error mb-4 opacity-50"
          />
          <h3 className="text-xl font-semibold mb-2 text-error">
            Error loading workspace
          </h3>
          <p className="text-muted-foreground mb-6">
            {workspaceError || "Workspace not found"}
          </p>
          <button
            onClick={() => navigate("/workspaces")}
            className="px-6 py-3 bg-primary text-background rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            Back to Workspaces
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onClose={closeToast} />
      <div className="w-full space-y-6 p-6">
        <Breadcrumb
          rootLink={{ label: "Workspaces", path: "/workspaces" }}
          items={[{ label: workspace.name }]}
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="mb-2 break-words text-2xl font-semibold tracking-tight text-slate-900 dark:text-foreground sm:text-3xl">
              {workspace.name}
            </h1>
            <p className="text-sm text-slate-500 dark:text-muted-foreground sm:text-base">
              {workspace.description || "—"}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-muted-foreground sm:gap-4">
              <div className="flex items-center gap-1.5">
                <FolderKanban className="h-4 w-4 shrink-0" aria-hidden />
                <span>{projects.length} projects</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="h-4 w-4 shrink-0" aria-hidden />
                <span>{workspace.members?.length || 0} members</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            <Protected requirePermission={canEditWorkspace}>
              <Button
                type="button"
                onClick={() => setIsEditWorkspaceModalOpen(true)}
                className="gap-2"
              >
                <Edit2 className="h-4 w-4" aria-hidden />
                Edit workspace
              </Button>
            </Protected>
            {canDeleteWorkspacePermission && (
              <div className="relative" ref={workspaceMenuRef}>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  aria-expanded={workspaceMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Workspace options"
                  onClick={() => setWorkspaceMenuOpen((o) => !o)}
                >
                  <MoreVertical className="h-4 w-4" aria-hidden />
                </Button>
                {workspaceMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-40 mt-1 min-w-40 overflow-hidden rounded-lg border border-border bg-card py-1 shadow-lg"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-muted dark:text-red-400"
                      onClick={() => {
                        setWorkspaceMenuOpen(false);
                        void handleDeleteWorkspace();
                      }}
                    >
                      <Trash2 className="h-4 w-4 shrink-0" aria-hidden />
                      Delete workspace
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-4 overflow-x-auto border-b border-border">
          <div className="flex gap-4 sm:gap-6 min-w-max">
            <button
              onClick={() => setActiveTab("projects")}
              className={`pb-3 px-2 font-medium transition-colors relative ${
                activeTab === "projects"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Projects
              {activeTab === "projects" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("members")}
              className={`pb-3 px-2 font-medium transition-colors relative ${
                activeTab === "members"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Members
              {activeTab === "members" && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
              )}
            </button>
          </div>
        </div>

        {/* Projects Tab */}
        {activeTab === "projects" && (
          <div>
            {!projectsLoading && (
              <div className="mb-6 flex justify-end">
                <Protected requirePermission={canCreateProject}>
                  <Button
                    type="button"
                    onClick={() => setIsCreateProjectModalOpen(true)}
                    className="w-full gap-2 sm:w-auto"
                  >
                    <Plus className="h-5 w-5" aria-hidden />
                    New Project
                  </Button>
                </Protected>
              </div>
            )}

            {projectsLoading ? (
              <div className="text-center py-16">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">Loading projects...</p>
              </div>
            ) : (
              <>
                {projects.length > 0 ? (
                  <div className="space-y-0">
                    {/* Only show root projects (projects without parentId) */}
                    {projects
                      .filter((project) => !project.parentId)
                      .map((project) => (
                        <AccordionProjectCard
                          key={project.id}
                          project={project}
                          allProjects={projects}
                          onClick={() => navigate(`/projects/${project.id}`)}
                          onEditProject={handleEditProject}
                          onDeleteProject={handleDeleteProject}
                        />
                      ))}
                  </div>
                ) : (
                  <div className="py-16 text-center">
                    <FolderKanban
                      className="mx-auto mb-4 h-12 w-12 text-muted-foreground opacity-50"
                      aria-hidden
                    />
                    <p className="text-muted-foreground">
                      No projects yet — use &quot;New Project&quot; above to add
                      one.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Members Tab */}
        {activeTab === "members" && (
          <div>
            <div className="mb-6 flex justify-end">
              {canInviteNewMembers && (
                <Button
                  type="button"
                  onClick={() => setIsInviteMemberModalOpen(true)}
                  className="gap-2"
                >
                  <Plus className="h-5 w-5" aria-hidden />
                  Invite Member
                </Button>
              )}
            </div>

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left py-3 px-4 font-medium text-sm">
                        Member
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-sm">
                        Role
                      </th>
                      <th className="text-left py-3 px-4 font-medium text-sm">
                        Joined
                      </th>
                      <th className="text-right py-3 px-4 font-medium text-sm">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {workspace.members?.map((member) => {
                      const user = member.user;
                      const displayName = user
                        ? user.firstName && user.lastName
                          ? `${user.firstName} ${user.lastName}`
                          : user.userName
                        : `User ${member.userId.substring(0, 8)}...`;
                      const displayEmail = user?.email || "No email";
                      const avatarInitial = user
                        ? (
                            user.firstName?.[0] ||
                            user.userName?.[0] ||
                            "?"
                          ).toUpperCase()
                        : member.userId[0]?.toUpperCase() || "?";

                      return (
                        <tr
                          key={member.userId}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {user?.avatarUrl ? (
                                <img
                                  src={user.avatarUrl}
                                  alt={displayName}
                                  className="w-10 h-10 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-10 h-10 gradient-primary rounded-full flex items-center justify-center text-background font-bold">
                                  {avatarInitial}
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{displayName}</p>
                                <p className="text-sm text-muted-foreground">
                                  {displayEmail}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <RoleBadge role={member.workspaceRole} size="sm" />
                          </td>
                          <td className="py-3 px-4 text-sm text-muted-foreground">
                            {new Date(member.joinedAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {(() => {
                              const isCurrentUser =
                                member.userId === currentUserId ||
                                member.user?.id === currentUserId;

                              // Check if this member is the workspace owner
                              // workspace.owner is an object with id property
                              const isMemberOwner =
                                workspace &&
                                workspace.owner &&
                                (workspace.owner.id === member.userId ||
                                  workspace.owner.id === member.user?.id);

                              if (isCurrentUser) {
                                // Current user can leave if they're not the owner
                                if (canLeaveWorkspace) {
                                  return (
                                    <button
                                      onClick={() =>
                                        handleRemoveMember(member.userId)
                                      }
                                      className="px-3 py-1 text-sm text-warning hover:bg-warning/10 rounded transition-colors"
                                    >
                                      Leave
                                    </button>
                                  );
                                } else if (isWorkspaceOwner) {
                                  return (
                                    <span className="text-xs text-muted-foreground">
                                      Transfer ownership first
                                    </span>
                                  );
                                }
                              } else if (
                                canRemoveOtherMembers &&
                                !isMemberOwner
                              ) {
                                // Owner can remove other members (but not other owners)
                                return (
                                  <button
                                    onClick={() =>
                                      handleRemoveMember(member.userId)
                                    }
                                    className="px-3 py-1 text-sm text-error hover:bg-error/10 rounded transition-colors"
                                  >
                                    Remove
                                  </button>
                                );
                              }
                              return null;
                            })()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {(!workspace.members || workspace.members.length === 0) && (
              <div className="text-center py-16">
                <Users
                  size={48}
                  className="mx-auto text-muted-foreground mb-4 opacity-50"
                />
                <p className="text-muted-foreground mb-4">No members yet</p>
                {canInviteNewMembers && (
                  <button
                    onClick={() => setIsInviteMemberModalOpen(true)}
                    className="inline-flex items-center gap-2 px-6 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors"
                  >
                    <Plus size={20} />
                    Invite First Member
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <CreateWorkspaceModal
        isOpen={isEditWorkspaceModalOpen}
        onClose={() => setIsEditWorkspaceModalOpen(false)}
        onCreate={handleUpdateWorkspace}
        initialData={{
          name: workspace.name,
          description: workspace.description,
        }}
      />

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onCreate={handleCreateProject}
        workspaceId={workspaceId}
      />

      {/* Edit Project Modal */}
      {editingProject && (
        <CreateProjectModal
          isOpen={!!editingProject}
          onClose={() => setEditingProject(null)}
          onCreate={handleUpdateProject}
          workspaceId={workspaceId}
          initialData={{
            name: editingProject.name,
            description: editingProject.description,
            status: editingProject.status,
          }}
        />
      )}

      {/* Invite Member Modal */}
      <InviteMemberModal
        isOpen={isInviteMemberModalOpen}
        onClose={() => setIsInviteMemberModalOpen(false)}
        onInvite={handleInviteMember}
        projectName={workspace.name}
        entityType="workspace"
      />
    </>
  );
};
