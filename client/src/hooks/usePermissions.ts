import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types";

// Role hierarchy: admin > workspace-owner > workspace-manager > workspace-member > project-manager > project-member
export type Role = UserRole;

/**
 * Context-aware permissions hook for SaaS multi-tenant architecture.
 * 
 * IMPORTANT: Permissions are context-based, not global!
 * - Same user can be "workspace-owner" in Workspace A but "workspace-member" in Workspace B
 * - Always pass the contextRole from the API response (workspace.userRole, project.userRole, task.userRole)
 * 
 * @param contextRole - The user's role in the current context (from API response)
 * @returns Permission check functions
 */
export const usePermissions = (contextRole?: Role) => {
  const { user } = useAuth();

  /**
   * Check if user has a specific role or higher in the current context
   * @param requiredRole - Minimum role required
   * @param role - Role to check (defaults to contextRole)
   */
  const hasRole = (requiredRole: Role, role?: Role): boolean => {
    if (!user) return false;

    const roleToCheck = role || contextRole;
    if (!roleToCheck) return false;

    const roleHierarchy: Record<Role, number> = {
      admin: 6,
      "workspace-owner": 5,
      "workspace-manager": 4,
      "workspace-member": 3,
      "project-manager": 2,
      "project-member": 1,
    };

    const userRoleLevel = roleHierarchy[roleToCheck] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole] || 0;

    return userRoleLevel >= requiredRoleLevel;
  };

  // Workspace permissions (require workspace context)
  const canCreateWorkspace = () => !!user; // Any authenticated user can create workspace
  const canEditWorkspace = () => hasRole("workspace-manager");
  const canDeleteWorkspace = () => hasRole("workspace-owner");
  const canInviteWorkspaceMembers = () => hasRole("workspace-owner");
  const canRemoveWorkspaceMembers = () => hasRole("workspace-owner");

  // Project permissions (require project or workspace context)
  const canCreateProject = () => hasRole("workspace-manager"); // Need workspace-manager or higher
  const canEditProject = () => hasRole("project-manager"); // Project manager or workspace manager/owner
  const canDeleteProject = () => hasRole("project-manager");
  const canInviteProjectMembers = () => hasRole("project-manager");
  const canRemoveProjectMembers = () => hasRole("project-manager");

  // Task permissions (require project context)
  const canCreateTask = () => hasRole("project-member");
  const canEditTask = () => hasRole("project-member");
  const canDeleteTask = () => hasRole("project-manager");
  const canAssignTask = () => hasRole("project-member");
  const canCommentOnTask = () => hasRole("project-member");

  // Analytics and export permissions
  const canViewAnalytics = () => hasRole("project-member");
  const canExportData = () => hasRole("workspace-manager");

  return {
    hasRole,
    // Workspace
    canCreateWorkspace,
    canEditWorkspace,
    canDeleteWorkspace,
    canInviteWorkspaceMembers,
    canRemoveWorkspaceMembers,
    // Project
    canCreateProject,
    canEditProject,
    canDeleteProject,
    canInviteProjectMembers,
    canRemoveProjectMembers,
    // Task
    canCreateTask,
    canEditTask,
    canDeleteTask,
    canAssignTask,
    canCommentOnTask,
    // Analytics
    canViewAnalytics,
    canExportData,
  };
};
