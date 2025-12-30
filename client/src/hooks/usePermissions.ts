import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types";

// Role hierarchy: admin > workspace-manager > workspace-member > project-manager > project-member
export type Role = UserRole;

export const usePermissions = () => {
  const { user } = useAuth();

  const hasRole = (requiredRole: Role): boolean => {
    if (!user) return false;

    const roleHierarchy: Record<Role, number> = {
      admin: 6,
      "workspace-owner": 5,
      "workspace-manager": 4,
      "workspace-member": 3,
      "project-manager": 2,
      "project-member": 1,
    };

    const userRoleLevel = roleHierarchy[user.role as Role] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole] || 0;

    return userRoleLevel >= requiredRoleLevel;
  };

  // Workspace permissions
  // Any authenticated user can create workspace
  const canCreateWorkspace = () => !!user;
  // Workspace manager or owner can edit
  const canEditWorkspace = () => hasRole("workspace-manager") || hasRole("workspace-owner");
  // Workspace owner or admin can delete
  const canDeleteWorkspace = () => hasRole("admin") || hasRole("workspace-owner");

  // Project permissions
  // Any authenticated user who is a workspace member can create project
  const canCreateProject = () => !!user;
  const canEditProject = () => hasRole("project-manager") || hasRole("workspace-manager") || hasRole("workspace-owner");
  const canDeleteProject = () => hasRole("workspace-manager") || hasRole("workspace-owner");

  // Task permissions
  const canCreateTask = () => hasRole("project-member");
  const canEditTask = () => hasRole("project-member");
  const canDeleteTask = () => hasRole("project-manager");

  // Member management permissions
  // Project manager, workspace manager, workspace owner, and admin can invite members
  const canInviteMembers = () => hasRole("project-manager") || hasRole("workspace-manager") || hasRole("workspace-owner") || hasRole("admin");
  const canRemoveMembers = () => hasRole("project-manager") || hasRole("workspace-manager") || hasRole("workspace-owner") || hasRole("admin");
  const canChangeRoles = () => hasRole("admin");

  // Analytics and export permissions
  const canViewAnalytics = () => hasRole("project-member");
  const canExportData = () => hasRole("workspace-manager");

  return {
    hasRole,
    canCreateWorkspace,
    canEditWorkspace,
    canDeleteWorkspace,
    canCreateProject,
    canEditProject,
    canDeleteProject,
    canCreateTask,
    canEditTask,
    canDeleteTask,
    canInviteMembers,
    canRemoveMembers,
    canChangeRoles,
    canViewAnalytics,
    canExportData,
  };
};
