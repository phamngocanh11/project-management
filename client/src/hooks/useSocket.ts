import { useEffect } from "react";
import { socketService } from "../services/socket";
import { useAuth } from "./useAuth";

export const useSocket = () => {
  const { user } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem("token");
    
    // Only connect if we have both token and user
    if (token && user && user.id) {
      try {
        socketService.connect(token);
      } catch (error) {
        console.error("Failed to connect socket:", error);
      }

      return () => {
        // Cleanup on unmount
        socketService.removeAllListeners();
      };
    }
  }, [user]);

  return socketService;
};

// Hook for workspace-specific socket events
export const useWorkspaceSocket = (workspaceId: string | undefined) => {
  const socket = useSocket();

  useEffect(() => {
    if (workspaceId && socket.isConnected()) {
      socket.joinWorkspace(workspaceId);

      return () => {
        socket.leaveWorkspace(workspaceId);
      };
    }
  }, [workspaceId, socket]);

  return socket;
};

// Hook for project-specific socket events
export const useProjectSocket = (projectId: string | undefined) => {
  const socket = useSocket();

  useEffect(() => {
    if (projectId && socket.isConnected()) {
      socket.joinProject(projectId);

      return () => {
        socket.leaveProject(projectId);
      };
    }
  }, [projectId, socket]);

  return socket;
};
