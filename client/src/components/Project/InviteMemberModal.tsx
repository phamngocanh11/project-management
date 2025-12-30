import React from "react";
import { useState, useEffect } from "react";
import { X, UserPlus, Search } from "lucide-react";
import { authAPI } from "../../api/auth";
import type { User } from "../../types";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvite: (userId: string, role: string) => void;
  projectName: string;
  entityType?: "project" | "workspace";
  availableRoles?: string[];
}

export const InviteMemberModal: React.FC<InviteMemberModalProps> = ({
  isOpen,
  onClose,
  onInvite,
  projectName,
  entityType = "project",
  availableRoles,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const defaultRole = entityType === "workspace" ? "workspace-member" : "project-member";
  const [selectedRole, setSelectedRole] = useState(defaultRole);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
        setUsers(results);
      } catch (error) {
        console.error("Failed to search users:", error);
        setUsers([]);
      } finally {
        setIsSearching(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300); // Debounce 300ms
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setIsSubmitting(true);
    try {
      await onInvite(selectedUser, selectedRole);
      setSearchQuery("");
      setSelectedUser(null);
      setSelectedRole(defaultRole);
      onClose();
    } catch (error) {
      console.error("Failed to invite member:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 gradient-primary rounded-lg flex items-center justify-center flex-shrink-0">
              <UserPlus size={18} className="sm:w-5 sm:h-5 text-background" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold truncate">Invite Member</h2>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">To {projectName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Search User <span className="text-error">*</span>
            </label>
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full pl-10 pr-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                autoFocus
              />
            </div>
          </div>

          {searchQuery && (
            <div className="max-h-48 overflow-y-auto border border-border rounded-lg">
              {isSearching ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  Searching...
                </div>
              ) : users.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  No users found
                </div>
              ) : (
                users.map((user) => {
                  const displayName = user.firstName && user.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : user.userName;
                  const avatarInitial = (user.firstName?.[0] || user.userName?.[0] || "?").toUpperCase();

                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        setSelectedUser(user.id);
                        setSearchQuery(displayName);
                      }}
                      className={`w-full flex items-center gap-3 p-3 hover:bg-muted transition-colors ${
                        selectedUser === user.id ? "bg-muted" : ""
                      }`}
                    >
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={displayName}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-sm">
                          {avatarInitial}
                        </div>
                      )}
                      <div className="flex-1 text-left">
                        <p className="font-medium text-sm">{displayName}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              Role <span className="text-error">*</span>
            </label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            >
              {entityType === "workspace" ? (
                <>
                  <option value="workspace-member">Workspace Member</option>
                  <option value="workspace-manager">Workspace Manager</option>
                </>
              ) : (
                <>
                  <option value="project-member">Project Member</option>
                  <option value="project-manager">Project Manager</option>
                  <option value="viewer">Viewer</option>
                </>
              )}
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-primary hover:bg-primary/90 text-background rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting || !selectedUser}
            >
              {isSubmitting ? "Inviting..." : "Invite Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
