"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { connectToDatabase } = require("../configs/db");
const { User, Workspace, WorkspaceMember, Project, ProjectMember } = require("../models");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function fixAllMemberships() {
  try {
    await connectToDatabase();
    console.log("🔧 Fixing all memberships...\n");
    
    // Get all users
    const users = await User.find();
    console.log(`👥 Found ${users.length} users`);
    
    // Get all workspaces
    const workspaces = await Workspace.find();
    console.log(`📁 Found ${workspaces.length} workspaces\n`);
    
    for (const workspace of workspaces) {
      console.log(`\n📁 Workspace: ${workspace.name}`);
      
      // Add all users as workspace members if not already
      for (const user of users) {
        const existing = await WorkspaceMember.findOne({
          workspaceId: workspace._id,
          userId: user._id,
        });
        
        if (!existing) {
          // Check if user is creator
          const isCreator = workspace.createdBy?.toString() === user._id.toString();
          const role = isCreator ? "workspace-owner" : "workspace-member";
          
          await WorkspaceMember.create({
            workspaceId: workspace._id,
            userId: user._id,
            role: role,
            createdBy: user._id,
          });
          console.log(`  ✅ Added ${user.userName} as ${role}`);
        }
      }
      
      // Get all projects in this workspace
      const projects = await Project.find({ workSpaceId: workspace._id });
      console.log(`  📊 Found ${projects.length} projects`);
      
      for (const project of projects) {
        console.log(`\n  📊 Project: ${project.name}`);
        
        // Add all users as project members if not already
        for (const user of users) {
          const existing = await ProjectMember.findOne({
            projectId: project._id,
            userId: user._id,
          });
          
          if (!existing) {
            // Check if user is creator
            const isCreator = project.createdBy?.toString() === user._id.toString();
            const role = isCreator ? "project-manager" : "project-member";
            
            await ProjectMember.create({
              projectId: project._id,
              userId: user._id,
              role: role,
              createdBy: user._id,
            });
            console.log(`    ✅ Added ${user.userName} as ${role}`);
          }
        }
      }
    }
    
    console.log("\n✅ All memberships fixed!");
    console.log("\n📊 Summary:");
    
    const totalWsMembers = await WorkspaceMember.countDocuments();
    const totalProjMembers = await ProjectMember.countDocuments();
    
    console.log(`  - Workspace members: ${totalWsMembers}`);
    console.log(`  - Project members: ${totalProjMembers}`);
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

fixAllMemberships();
