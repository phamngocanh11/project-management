import type React from "react";
import { useState, useMemo } from "react";
import { Search, User, LogOut, Settings, Sun, Moon } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { NotificationBell } from "../Notifications/NotificationBell";
import { useNotifications } from "../../hooks/useNotifications";
import { useAuth } from "../../hooks/useAuth";
import { useTheme, useResolvedDarkMode } from "../../hooks/useTheme";
import { cn } from "../../lib/utils";

function titleForPath(pathname: string, search: string): string {
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname === "/my-tasks") {
    const v = new URLSearchParams(search).get("view");
    if (v === "calendar") return "Calendar";
    return "My Tasks";
  }
  if (pathname === "/created-by-me") return "Created By Me";
  if (pathname === "/projects") return "Projects";
  if (pathname.startsWith("/projects/")) return "Project";
  if (pathname === "/workspaces") return "Workspaces";
  if (pathname.startsWith("/workspaces/") && pathname.includes("/projects")) {
    return "Projects";
  }
  if (pathname.startsWith("/workspaces/")) return "Workspace";
  if (pathname === "/analytics") return "Analytics";
  if (pathname === "/reports") return "Reports";
  if (pathname === "/settings") return "Settings";
  if (pathname === "/profile") return "Profile";
  if (pathname === "/people") return "People";
  return "Task Flow";
}

function subtitleForPath(pathname: string): string | null {
  if (pathname === "/dashboard") {
    return "Command center for your work";
  }
  return null;
}

export const Header: React.FC = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { setTheme } = useTheme();
  const isDark = useResolvedDarkMode();

  const pageTitle = useMemo(
    () => titleForPath(location.pathname, location.search),
    [location.pathname, location.search]
  );
  const pageSubtitle = useMemo(
    () => subtitleForPath(location.pathname),
    [location.pathname]
  );

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };
  const {
    notifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
  } = useNotifications();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 shrink-0 items-center md:max-w-[min(280px,40%)]">
          <div className="flex min-w-0 flex-col justify-center leading-tight">
            <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 md:text-xl">
              {pageTitle}
            </h1>
            {pageSubtitle && (
              <p className="hidden truncate text-xs leading-tight text-muted-foreground sm:block">
                {pageSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-center">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(new CustomEvent("app:open-global-search"))
            }
            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-input border border-border rounded-xl hover:border-primary/50 transition-colors w-full max-w-xl min-w-0 shadow-sm"
          >
            <Search size={18} className="text-muted-foreground shrink-0" />
            <span className="text-muted-foreground text-sm truncate">
              Search tasks, projects…
            </span>
            <kbd className="ml-auto px-2 py-1 text-[10px] bg-muted rounded-md border border-border hidden lg:inline shrink-0">
              Ctrl+K
            </kbd>
          </button>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
          <NotificationBell
            notifications={notifications}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
            onDelete={deleteNotification}
            onClearAll={clearAll}
          />

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className={cn(
                "flex items-center gap-2 p-1.5 rounded-xl border border-transparent hover:bg-muted transition-colors",
                isProfileOpen && "bg-muted border-border"
              )}
              aria-label="Account menu"
            >
              {user?.avatarUrl && !avatarLoadFailed ? (
                <img
                  src={user.avatarUrl}
                  alt={user.firstName || user.userName || "User"}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-border"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarLoadFailed(true)}
                />
              ) : (
                <div className="w-9 h-9 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-sm ring-2 ring-border">
                  {user?.firstName?.[0]?.toUpperCase() ||
                    user?.userName?.[0]?.toUpperCase() ||
                    "U"}
                </div>
              )}
            </button>

            {isProfileOpen && (
              <>
                <button
                  type="button"
                  className="fixed inset-0 z-40 cursor-default"
                  aria-label="Close menu"
                  onClick={() => setIsProfileOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-xl shadow-xl z-50 max-w-[calc(100vw-2rem)]">
                  <div className="p-4 border-b border-border">
                    <p className="font-semibold">
                      {user?.firstName && user?.lastName
                        ? `${user.firstName} ${user.lastName}`
                        : user?.userName || "User"}
                    </p>
                    <p className="text-sm text-muted-foreground truncate">
                      {user?.email || "user@example.com"}
                    </p>
                  </div>
                  <div className="py-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigate("/profile");
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors"
                    >
                      <User size={18} />
                      <span>Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigate("/settings");
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors"
                    >
                      <Settings size={18} />
                      <span>Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors"
                    >
                      {isDark ? <Moon size={18} strokeWidth={1.5} /> : <Sun size={18} strokeWidth={1.5} />}
                      <span>
                        {isDark ? "Switch to Light" : "Switch to Dark"}
                      </span>
                    </button>
                    <div className="border-t border-border my-2" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-error/10 text-error transition-colors"
                    >
                      <LogOut size={18} />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
};
