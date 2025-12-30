import type React from "react";
import { useState, useEffect } from "react";
import { Plus, X, UserPlus } from "lucide-react";
import type { User } from "../../types";

interface TaskCoordinatorsProps {
  coordinators: User[];
  onAdd: (userId: string) => void;
  onRemove: (userId: string) => void;
  canEdit?: boolean;
}

export const TaskCoordinators: React.FC<TaskCoordinatorsProps> = ({
  coordinators,
  onAdd,
  onRemove,
  canEdit = false,
}) => {
  const [isAddingCoordinator, setIsAddingCoordinator] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  // Search users when searchQuery changes (debounced)
  useEffect(() => {
    if (!isAddingCoordinator) {
      setAvailableUsers([]);
      return;
    }

    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setAvailableUsers([]);
        return;
      }

      try {
        setLoading(true);
        const { authAPI } = await import("../../api/auth");
        const users = await authAPI.searchUsers(searchQuery.trim());
        // Filter out users who are already coordinators
        const filtered = users.filter(
          (user) => !coordinators.find((c) => c.id === user.id)
        );
        setAvailableUsers(filtered);
      } catch (err) {
        console.error("Failed to search users:", err);
        setAvailableUsers([]);
      } finally {
        setLoading(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300); // Debounce 300ms
    return () => clearTimeout(timeoutId);
  }, [searchQuery, isAddingCoordinator, coordinators]);

  const filteredUsers = availableUsers.filter(
    (user) =>
      user.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${user.firstName} ${user.lastName}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  const handleAddCoordinator = (userId: string) => {
    onAdd(userId);
    setIsAddingCoordinator(false);
    setSearchQuery("");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="block text-sm font-medium">Coordinators</label>
        {canEdit && (
          <button
            onClick={() => setIsAddingCoordinator(true)}
            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
          >
            <Plus size={14} />
            Add
          </button>
        )}
      </div>

      {/* Coordinator List */}
      <div className="space-y-2 mb-3">
        {coordinators.length === 0 ? (
          <p className="text-sm text-muted-foreground">No coordinators assigned</p>
        ) : (
          coordinators.map((coordinator) => (
            <div
              key={coordinator.id}
              className="flex items-center justify-between p-2 bg-muted/30 rounded-lg"
            >
              <div className="flex items-center gap-2">
                {coordinator.avatarUrl ? (
                  <img
                    src={coordinator.avatarUrl}
                    alt={coordinator.firstName && coordinator.lastName
                      ? `${coordinator.firstName} ${coordinator.lastName}`
                      : coordinator.userName}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-xs">
                    {coordinator.userName?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium">
                    {coordinator.firstName && coordinator.lastName
                      ? `${coordinator.firstName} ${coordinator.lastName}`
                      : coordinator.userName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {coordinator.email}
                  </p>
                </div>
              </div>
              {canEdit && (
                <button
                  onClick={() => onRemove(coordinator.id)}
                  className="p-1 hover:bg-error/10 text-error rounded transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add Coordinator Modal */}
      {isAddingCoordinator && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setIsAddingCoordinator(false);
            setSearchQuery("");
          }}
        >
          <div 
            className="bg-card border border-border rounded-xl w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
                  <UserPlus size={20} className="text-background" />
                </div>
                <h3 className="font-semibold text-lg">Add Coordinator</h3>
              </div>
              <button
                onClick={() => {
                  setIsAddingCoordinator(false);
                  setSearchQuery("");
                }}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users..."
                className="w-full px-4 py-2 bg-input border border-border rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all mb-3"
                autoFocus
              />

              <div className="max-h-64 overflow-y-auto space-y-2">
                {loading ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Searching...
                  </p>
                ) : filteredUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    {searchQuery.trim() ? "No users found" : "Type to search users..."}
                  </p>
                ) : (
                  filteredUsers.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => handleAddCoordinator(user.id)}
                      className="w-full flex items-center gap-3 p-3 hover:bg-muted rounded-lg transition-colors"
                    >
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.firstName && user.lastName
                            ? `${user.firstName} ${user.lastName}`
                            : user.userName}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 gradient-primary rounded-full flex items-center justify-center text-background font-bold text-xs">
                          {user.userName?.[0]?.toUpperCase() || "?"}
                        </div>
                      )}
                      <div className="flex-1 text-left">
                        <p className="text-sm font-medium">
                          {user.firstName && user.lastName
                            ? `${user.firstName} ${user.lastName}`
                            : user.userName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
