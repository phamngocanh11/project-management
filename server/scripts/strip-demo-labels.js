/* eslint-disable no-console */
"use strict";

const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { connectToDatabase } = require("../configs/db");
const { Workspace, Project, Task } = require("../models");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const stripPrefix = (value) => {
  if (typeof value !== "string") return value;
  return value.replace(/^\s*\[DEMO\]\s*/i, "").trim();
};

async function main() {
  await connectToDatabase();

  const workspaces = await Workspace.find({ name: { $regex: /^\s*\[DEMO\]/i } })
    .select("_id name")
    .lean();
  const projects = await Project.find({ name: { $regex: /^\s*\[DEMO\]/i } })
    .select("_id name")
    .lean();
  const tasks = await Task.find({ name: { $regex: /^\s*\[DEMO\]/i } })
    .select("_id name")
    .lean();

  console.log("Found to update:", {
    workspaces: workspaces.length,
    projects: projects.length,
    tasks: tasks.length,
  });

  for (const w of workspaces) {
    await Workspace.updateOne({ _id: w._id }, { $set: { name: stripPrefix(w.name) } });
  }
  for (const p of projects) {
    await Project.updateOne({ _id: p._id }, { $set: { name: stripPrefix(p.name) } });
  }
  for (const t of tasks) {
    await Task.updateOne({ _id: t._id }, { $set: { name: stripPrefix(t.name) } });
  }

  console.log("✅ Done stripping [DEMO] labels.");
  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("❌ strip-demo-labels failed:", err);
  process.exitCode = 1;
  mongoose.connection.close().catch(() => {});
});

