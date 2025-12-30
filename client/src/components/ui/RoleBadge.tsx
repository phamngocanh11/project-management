import React from "react";
import { UserRole } from "../../types";

type RoleType = UserRole | "workspace-owner" | "workspace-manager" | "workspace-member" | "project-manager" | "project-member" | "viewer";

interface RoleBadgeProps {
  role: RoleType;
  size?: "sm" | "md" | "lg";
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, size = "md" }) => {
  const roleColors: Record<string, string> = {
    admin: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    "workspace-owner": "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
    "workspace-manager": "bg-blue-500/20 text-blue-400 border-blue-500/30",
    "workspace-member": "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    "project-manager": "bg-green-500/20 text-green-400 border-green-500/30",
    "project-member": "bg-gray-500/20 text-gray-400 border-gray-500/30",
    "viewer": "bg-gray-400/20 text-gray-300 border-gray-400/30",
  };

  const roleLabels: Record<string, string> = {
    admin: "ADMIN",
    "workspace-owner": "OWNER",
    "workspace-manager": "WS MANAGER",
    "workspace-member": "WS MEMBER",
    "project-manager": "PROJ MANAGER",
    "project-member": "PROJ MEMBER",
    "viewer": "VIEWER",
  };

  const sizes = {
    sm: "text-[10px] px-1.5 py-0.5",
    md: "text-xs px-2 py-1",
    lg: "text-sm px-3 py-1.5",
  };

  const colorClass = roleColors[role] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
  const label = roleLabels[role] || role.toUpperCase();

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border ${colorClass} ${sizes[size]}`}
    >
      {label}
    </span>
  );
};
