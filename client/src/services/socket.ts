import { io, Socket } from "socket.io-client";

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(token: string) {
    if (this.socket?.connected) {
      return this.socket;
    }

    const serverUrl = import.meta.env.VITE_API_URL || "http://localhost:4000";

    this.socket = io(serverUrl, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: this.maxReconnectAttempts,
    });

    this.setupEventListeners();
    return this.socket;
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on("connect", () => {
      console.log("✅ WebSocket connected");
      this.reconnectAttempts = 0;
    });

    this.socket.on("disconnect", (reason) => {
      console.log("❌ WebSocket disconnected:", reason);
    });

    this.socket.on("connect_error", (error) => {
      console.error("WebSocket connection error:", error.message);
      this.reconnectAttempts++;

      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error("Max reconnection attempts reached");
        this.disconnect();
      }
    });

    this.socket.on("reconnect", (attemptNumber) => {
      console.log(`🔄 WebSocket reconnected after ${attemptNumber} attempts`);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Join workspace room
  joinWorkspace(workspaceId: string) {
    this.socket?.emit("join:workspace", workspaceId);
  }

  // Leave workspace room
  leaveWorkspace(workspaceId: string) {
    this.socket?.emit("leave:workspace", workspaceId);
  }

  // Join project room
  joinProject(projectId: string) {
    this.socket?.emit("join:project", projectId);
  }

  // Leave project room
  leaveProject(projectId: string) {
    this.socket?.emit("leave:project", projectId);
  }

  // Listen for new notifications
  onNotification(callback: (notification: any) => void) {
    this.socket?.on("notification:new", callback);
  }

  // Listen for task updates
  onTaskUpdate(callback: (task: any) => void) {
    this.socket?.on("task:updated", callback);
  }

  // Listen for task creation
  onTaskCreated(callback: (task: any) => void) {
    this.socket?.on("task:created", callback);
  }

  // Listen for task deletion
  onTaskDeleted(callback: (data: { taskId: string }) => void) {
    this.socket?.on("task:deleted", callback);
  }

  // Listen for comment added
  onCommentAdded(callback: (comment: any) => void) {
    this.socket?.on("comment:added", callback);
  }

  // Listen for project updates
  onProjectUpdate(callback: (project: any) => void) {
    this.socket?.on("project:updated", callback);
  }

  // Typing indicators
  startTyping(taskId: string, userName: string) {
    this.socket?.emit("typing:start", { taskId, userName });
  }

  stopTyping(taskId: string) {
    this.socket?.emit("typing:stop", { taskId });
  }

  onUserTyping(callback: (data: { userId: string; userName: string }) => void) {
    this.socket?.on("user:typing", callback);
  }

  onUserStoppedTyping(callback: (data: { userId: string }) => void) {
    this.socket?.on("user:stopped-typing", callback);
  }

  // Remove all listeners
  removeAllListeners() {
    this.socket?.removeAllListeners();
  }

  // Get socket instance
  getSocket() {
    return this.socket;
  }

  // Check if connected
  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
