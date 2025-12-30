"use strict";

const path = require("path");
const dotenv = require("dotenv");
const express = require("express");
const cors = require("cors");
const http = require("http");
const { connectToDatabase } = require("./configs/db");
const { initializeSocket } = require("./socket/index");

// Load env so PORT and others are available here too
dotenv.config({ path: path.resolve(__dirname, ".env") });

const app = express();
const httpServer = http.createServer(app);

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use("/auth", require("./routes/authRoutes"));
app.use("/api/workspaces", require("./routes/workspaceRoutes"));
app.use("/api/projects", require("./routes/projectRoutes"));
app.use("/api/tasks", require("./routes/taskRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/activities", require("./routes/activityRoutes"));
app.use("/api/search", require("./routes/searchRoutes"));
app.use("/api/upload", require("./routes/uploadRoutes"));
app.use("/profile", require("./routes/profileRoutes"));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const port = process.env.PORT || 4000;

(async () => {
  try {
    await connectToDatabase();
    
    // Initialize Socket.IO
    initializeSocket(httpServer);
    console.log("✅ Socket.IO initialized");
    
    httpServer.listen(port, () => {
      console.log(`✅ Server running on http://localhost:${port}`);
      console.log(`✅ WebSocket server ready`);
    });
  } catch (_err) {
    console.error("❌ Server startup error:", _err);
    process.exitCode = 1;
  }
})();
