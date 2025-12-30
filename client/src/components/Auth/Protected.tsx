import type React from "react";
import { usePermissions, type Role } from "../../hooks/usePermissions";

interface ProtectedProps {
  children: React.ReactNode;
  requiredRole?: Role;
  fallback?: React.ReactNode;
  requirePermission?: () => boolean;
}

export const Protected: React.FC<ProtectedProps> = ({
  children,
  requiredRole,
  fallback = null,
  requirePermission,
}) => {
  const { hasRole } = usePermissions();

  // Check role-based access
  if (requiredRole && !hasRole(requiredRole)) {
    return <>{fallback}</>;
  }

  // Check custom permission
  if (requirePermission && !requirePermission()) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
