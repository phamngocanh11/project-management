import type React from "react";
import { useState, useEffect } from "react";
import { X, UserPlus, Search } from "lucide-react";
import type { User } from "../../types";
import { authAPI } from "../../api/auth";

interface UserSelectorProps {
  selectedUser: User | null;
  onSelect: (user: User | null) => void;
  placeholder?: string;
  excludeUserIds?: string[];
  disabled?: boolean;
}

export const UserSelector: React.FC<UserSelectorProps> = ({
  selectedUser,
  onSelect,
  placeholder = "Select user...",
  excludeUserIds = [],
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Search users when query changes
  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setUsers([]);
        return;
      }

      setIsSearching(true);
      try {
        const results = await authAPI.searchUsers(searchQuery);
        // Filter out excluded users
        const filtered = results.filter(
          (user) => !excludeUserIds.includes(user.id)
        );
        setUsers(filtered);
      } catch (error) {
        console.error("Failed to search users:", error);
        setUsers([]);
      } finally {
        setIsSearching(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300); // Debounce 300ms
    return () => clearTimeout(timeoutId);
  }, [searchQuery, excludeUserIds]);

  const handleSelectUser = (user: User) => {
    onSelect(user);
    setIsOpen(false);
    setSearchQuery("");
  };

  const handleClear = () => {
    onSelect(null);
  };

  return (
    <div className="relative">
      {selectedUser ? (
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-background">
          {selectedUser.avatarUrl ? (
            <img
              src={selectedUser.avatarUrl}
              alt={selectedUser.firstName && selectedUser.lastName
                ? `${selectedUser.firstName} ${selectedUser.lastName}`
                : selectedUser.userName}
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-xs shrink-0">
              {selectedUser.userName?.[0]?.toUpperCase() || "?"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {selectedUser.firstName && selectedUser.lastName
                ? `${selectedUser.firstName} ${selectedUser.lastName}`
                : selectedUser.userName}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {selectedUser.email}
            </p>
          </div>
          {!disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
              aria-label="Remove assignee"
            >
              <X size={16} />
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(true)}
          disabled={disabled}
          className="flex w-full items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-left shadow-sm transition-colors hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-background"
        >
          <UserPlus size={16} className="text-muted-foreground shrink-0" />
          <span className="text-sm text-muted-foreground flex-1">{placeholder}</span>
        </button>
      )}

      {/* Dropdown */}
      {isOpen && !disabled && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-2xl z-50 max-h-64 overflow-hidden">
            <div className="p-3 border-b border-border">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search users..."
                  className="w-full pl-10 pr-3 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all text-sm"
                  autoFocus
                />
              </div>
            </div>

            <div className="overflow-y-auto max-h-48">
              {isSearching ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  Searching...
                </div>
              ) : users.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  {searchQuery.trim() ? "No users found" : "Type to search users..."}
                </div>
              ) : (
                <div className="p-2">
                  {users.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleSelectUser(user)}
                      className="w-full flex items-center gap-3 p-2 hover:bg-muted rounded-lg transition-colors"
                    >
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.firstName && user.lastName
                            ? `${user.firstName} ${user.lastName}`
                            : user.userName}
                          className="w-8 h-8 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-xs shrink-0">
                          {user.userName?.[0]?.toUpperCase() || "?"}
                        </div>
                      )}
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-sm font-medium truncate">
                          {user.firstName && user.lastName
                            ? `${user.firstName} ${user.lastName}`
                            : user.userName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {user.email}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

