import type React from "react";
import { useState } from "react";
import { Search, User, LogOut, Settings, Sun, Moon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { GlobalSearch } from "../Search/GlobalSearch";
import { NotificationBell } from "../Notifications/NotificationBell";
import { useNotifications } from "../../hooks/useNotifications";
import { useAuth } from "../../hooks/useAuth";
import { useTheme } from "../../hooks/useTheme";

export const Header: React.FC = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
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
      <header className="h-16 border-b border-border bg-card px-3 sm:px-6 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0 justify-center">
          <button
            onClick={() => setIsSearchOpen(true)}
            className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-input border border-border rounded-lg hover:border-primary transition-colors max-w-md w-full min-w-0"
          >
            <Search size={18} className="text-muted-foreground shrink-0" />
            <span className="text-muted-foreground text-sm hidden sm:inline truncate">
              Search tasks, projects...
            </span>
            <span className="text-muted-foreground text-sm sm:hidden">
              Search...
            </span>
            <kbd className="ml-auto px-2 py-1 text-xs bg-muted rounded border border-border hidden lg:inline">
              Ctrl+K
            </kbd>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <NotificationBell
            notifications={notifications}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
            onDelete={deleteNotification}
            onClearAll={clearAll}
          />

          <div className="relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 p-2 hover:bg-muted rounded-lg transition-colors"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.firstName || user.userName || "User"}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold">
                  {user?.firstName?.[0]?.toUpperCase() ||
                    user?.userName?.[0]?.toUpperCase() ||
                    "U"}
                </div>
              )}
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-xl shadow-2xl z-50 max-w-[calc(100vw-2rem)]">
                <div className="p-4 border-b border-border">
                  <p className="font-semibold">
                    {user?.firstName && user?.lastName
                      ? `${user.firstName} ${user.lastName}`
                      : user?.userName || "User"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {user?.email || "user@example.com"}
                  </p>
                </div>
                <div className="py-2">
                  <button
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
                    onClick={toggleTheme}
                    className="w-full flex items-center gap-3 px-4 py-2 hover:bg-muted transition-colors"
                  >
                    {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
                    <span>
                      {theme === "light" ? "Switch to Dark" : "Switch to Light"}
                    </span>
                  </button>
                  <div className="border-t border-border my-2"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 hover:bg-error/10 text-error transition-colors"
                  >
                    <LogOut size={18} />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </>
  );
};
