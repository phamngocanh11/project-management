"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { connectToDatabase } = require("../configs/db");
const { Workspace, WorkspaceMember, User } = require("../models");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function fixMyMembership() {
  try {
    await connectToDatabase();
    
    // Find your user
    const myUser = await User.findOne({ email: "phamngocanhtb03@gmail.com" });
    if (!myUser) {
      console.log("❌ User not found");
      process.exit(1);
    }
    
    // Find workspace
    const ws = await Workspace.findOne();
    
    // Check if already member
    const existing = await WorkspaceMember.findOne({
      workspaceId: ws._id,
      userId: myUser._id,
    });
    
    if (existing) {
      console.log("✅ You are already a workspace member");
    } else {
      await WorkspaceMember.create({
        workspaceId: ws._id,
        userId: myUser._id,
        role: "workspace-owner", // Make yourself owner
        createdBy: myUser._id,
      });
      console.log("✅ Added you to workspace as owner");
    }
    
    console.log("\n📊 Final counts:");
    const wsMembers = await WorkspaceMember.countDocuments({ workspaceId: ws._id });
    console.log(`Workspace members: ${wsMembers}`);
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

fixMyMembership();
