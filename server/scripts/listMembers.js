"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { connectToDatabase } = require("../configs/db");
const { Workspace, WorkspaceMember, Project, ProjectMember, User } = require("../models");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function listMembers() {
  try {
    await connectToDatabase();
    
    const ws = await Workspace.findOne();
    console.log('\n📁 Workspace:', ws.name);
    
    const wsMembers = await WorkspaceMember.find({ workspaceId: ws._id })
      .populate('userId', 'userName email');
    console.log('\n👥 Workspace members:');
    wsMembers.forEach(m => {
      console.log(`  - ${m.userId.userName} (${m.userId.email}) - ${m.role}`);
    });
    
    const projects = await Project.find({ workSpaceId: ws._id });
    for (const p of projects) {
      console.log(`\n📊 Project "${p.name}" members:`);
      const pMembers = await ProjectMember.find({ projectId: p._id })
        .populate('userId', 'userName email');
      pMembers.forEach(m => {
        console.log(`  - ${m.userId.userName} (${m.userId.email}) - ${m.role}`);
      });
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

listMembers();
