"use strict";

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { User } = require("../models");

let io;

// Initialize Socket.IO
function initializeSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error("Authentication error: No token provided"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.sub);

      if (!user) {
        return next(new Error("Authentication error: User not found"));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  // Connection handler
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.userId}`);

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // Join workspace rooms
    socket.on("join:workspace", (workspaceId) => {
      socket.join(`workspace:${workspaceId}`);
      console.log(`User ${socket.userId} joined workspace ${workspaceId}`);
    });

    // Leave workspace rooms
    socket.on("leave:workspace", (workspaceId) => {
      socket.leave(`workspace:${workspaceId}`);
      console.log(`User ${socket.userId} left workspace ${workspaceId}`);
    });

    // Join project rooms
    socket.on("join:project", (projectId) => {
      socket.join(`project:${projectId}`);
      console.log(`User ${socket.userId} joined project ${projectId}`);
    });

    // Leave project rooms
    socket.on("leave:project", (projectId) => {
      socket.leave(`project:${projectId}`);
      console.log(`User ${socket.userId} left project ${projectId}`);
    });

    // Typing indicators
    socket.on("typing:start", ({ taskId, userName }) => {
      socket.to(`task:${taskId}`).emit("user:typing", { userId: socket.userId, userName });
    });

    socket.on("typing:stop", ({ taskId }) => {
      socket.to(`task:${taskId}`).emit("user:stopped-typing", { userId: socket.userId });
    });

    // Disconnect handler
    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.userId}`);
    });
  });

  return io;
}

// Get Socket.IO instance
function getIO() {
  if (!io) {
    throw new Error("Socket.IO not initialized");
  }
  return io;
}

// Emit notification to specific user
function emitNotification(userId, notification) {
  if (io) {
    console.log(`📬 Emitting notification to user:${userId}`, {
      notificationId: notification.id,
      type: notification.type,
      message: notification.message?.substring(0, 50),
    });
    io.to(`user:${userId}`).emit("notification:new", notification);
  } else {
    console.warn("⚠️ Socket.IO not initialized, cannot emit notification");
  }
}

// Emit task update to project members
function emitTaskUpdate(projectId, task) {
  if (io) {
    io.to(`project:${projectId}`).emit("task:updated", task);
  }
}

// Emit task creation to project members
function emitTaskCreated(projectId, task) {
  if (io) {
    io.to(`project:${projectId}`).emit("task:created", task);
  }
}

// Emit task deletion to project members
function emitTaskDeleted(projectId, taskId) {
  if (io) {
    io.to(`project:${projectId}`).emit("task:deleted", { taskId });
  }
}

// Emit comment added
function emitCommentAdded(taskId, comment) {
  if (io) {
    io.to(`task:${taskId}`).emit("comment:added", comment);
  }
}

// Emit project update to workspace members
function emitProjectUpdate(workspaceId, project) {
  if (io) {
    io.to(`workspace:${workspaceId}`).emit("project:updated", project);
  }
}

module.exports = {
  initializeSocket,
  getIO,
  emitNotification,
  emitTaskUpdate,
  emitTaskCreated,
  emitTaskDeleted,
  emitCommentAdded,
  emitProjectUpdate,
};
