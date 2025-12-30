"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { connectToDatabase } = require("../configs/db");
const { User, Workspace, WorkspaceMember, Project, ProjectMember } = require("../models");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function addMoreMembers() {
  try {
    await connectToDatabase();
    console.log("✅ Connected to database");

    // Note: This script is kept for reference but test users are removed
    // Only test@example.com / password123 is kept as per requirements
    console.log("ℹ️  This script is deprecated. Use seedTestData.js instead.");
    process.exit(0);

    const createdUsers = [];
    for (const userData of additionalUsers) {
      let user = await User.findOne({ email: userData.email });
      if (!user) {
        user = await User.create({
          ...userData,
          hashedPassword,
          role: "workspace-member",
        });
        console.log(`✅ Created user: ${userData.email}`);
      } else {
        console.log(`ℹ️  User already exists: ${userData.email}`);
      }
      createdUsers.push(user);
    }

    // Get first workspace (or you can specify by name)
    const testWorkspace = await Workspace.findOne();
    if (!testWorkspace) {
      console.log("❌ No workspace found. Create a workspace first.");
      process.exit(1);
    }
    console.log(`📁 Using workspace: ${testWorkspace.name}`);

    // Add users to workspace
    for (const user of createdUsers) {
      const existingMember = await WorkspaceMember.findOne({
        workspaceId: testWorkspace._id,
        userId: user._id,
      });

      if (!existingMember) {
        await WorkspaceMember.create({
          workspaceId: testWorkspace._id,
          userId: user._id,
          role: "workspace-member",
          createdBy: user._id,
        });
        console.log(`✅ Added ${user.userName} to workspace`);
      }
    }

    // Get all projects in workspace
    const projects = await Project.find({ workSpaceId: testWorkspace._id });

    // Add users to projects
    for (const project of projects) {
      for (const user of createdUsers) {
        const existingMember = await ProjectMember.findOne({
          projectId: project._id,
          userId: user._id,
        });

        if (!existingMember) {
          await ProjectMember.create({
            projectId: project._id,
            userId: user._id,
            role: "project-member",
            createdBy: user._id,
          });
          console.log(`✅ Added ${user.userName} to project: ${project.name}`);
        }
      }
    }

    console.log("\n🎉 Additional members added successfully!");
    console.log("\n📝 New user credentials:");
    console.log("   alice@example.com / password123");
    console.log("   bob@example.com / password123");
    console.log("   charlie@example.com / password123");
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error adding members:", error);
    process.exit(1);
  }
}

addMoreMembers();
