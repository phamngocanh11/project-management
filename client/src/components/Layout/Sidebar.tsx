"use client";

import type React from "react";
import { useState } from "react";
import {
  Menu,
  X,
  Plus,
  LogOut,
  Settings,
  BarChart3,
  FileText,
  Sun,
  Moon,
  Monitor,
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  User,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useTheme } from "../../hooks/useTheme";
import { Protected } from "../Auth/Protected";
import { usePermissions } from "../../hooks/usePermissions";
import { RoleBadge } from "../ui/RoleBadge";

export const Sidebar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const { canCreateWorkspace } = usePermissions();

  const cycleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
  };

  const renderThemeIcon = () => {
    if (theme === "light") return <Sun size={18} />;
    return <Moon size={18} />;
  };

  const themeLabel = theme === "light" ? "Light theme" : "Dark theme";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { path: "/my-tasks", label: "My Tasks", icon: User },
    { path: "/created-by-me", label: "Created By Me", icon: FileText },
    { path: "/workspaces", label: "Workspaces", icon: FolderKanban },
    { path: "/analytics", label: "Analytics", icon: BarChart3 },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2.5 gradient-primary rounded-xl text-background shadow-lg hover:shadow-xl transition-all"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <div
        className={`fixed md:relative top-0 left-0 h-screen w-72 bg-sidebar/95 backdrop-blur-xl border-r border-sidebar-border transform transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } z-40 flex flex-col shadow-xl`}
      >
        <div className="p-6 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center text-background font-bold text-lg shadow-lg">
              P
            </div>
            <div>
              <h1 className="text-xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent">
                TaskFlow
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage your team
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all group ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-primary/20"
                    : "hover:bg-sidebar-accent text-sidebar-foreground hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon
                  size={20}
                  className={active ? "text-sidebar-primary-foreground" : ""}
                />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>


      </div>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm md:hidden z-30"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};
