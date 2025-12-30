"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { connectToDatabase } = require("../configs/db");
const { Workspace, WorkspaceMember, Project, ProjectMember } = require("../models");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function checkMembers() {
  try {
    await connectToDatabase();
    
    const ws = await Workspace.findOne();
    console.log('\n📁 Workspace:', ws.name);
    
    const wsMembers = await WorkspaceMember.countDocuments({ workspaceId: ws._id });
    console.log('👥 Workspace members:', wsMembers);
    
    const projects = await Project.find({ workSpaceId: ws._id });
    console.log('\n📊 Projects:');
    for (const p of projects) {
      const pMembers = await ProjectMember.countDocuments({ projectId: p._id });
      console.log(`  - "${p.name}": ${pMembers} members`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkMembers();
