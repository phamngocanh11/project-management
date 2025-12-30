"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { connectToDatabase } = require("../configs/db");
const { User, Workspace, WorkspaceMember, Project, ProjectMember, Task, Role } = require("../models");
const bcrypt = require("bcryptjs");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function seedTestData() {
  try {
    await connectToDatabase();
    console.log("✅ Connected to database");

    // Clear existing test data (optional - comment out if you want to keep existing data)
    // await User.deleteMany({ email: { $regex: /test/ } });
    // await Workspace.deleteMany({ name: { $regex: /Test/ } });
    // console.log("🗑️  Cleared existing test data");

    // Create test user
    const hashedPassword = await bcrypt.hash("password123", 10);
    let testUser = await User.findOne({ email: "test@example.com" });
    
    if (!testUser) {
      testUser = await User.create({
        email: "test@example.com",
        userName: "testuser",
        hashedPassword: hashedPassword,
        firstName: "Test",
        lastName: "User",
        role: "workspace-manager",
      });
      console.log("✅ Created test user: test@example.com / password123");
    } else {
      console.log("ℹ️  Test user already exists");
    }

    // Get roles
    const managerRole = await Role.findOne({ name: "workspace-manager" });
    const memberRole = await Role.findOne({ name: "workspace-member" });

    // Create test workspace
    let testWorkspace = await Workspace.findOne({ name: "Test Workspace" });
    
    if (!testWorkspace) {
      testWorkspace = await Workspace.create({
        name: "Test Workspace",
        description: "A workspace for testing purposes",
        owner: testUser._id,
        createdBy: testUser._id,
      });

      // Add user as workspace member
      await WorkspaceMember.create({
        userId: testUser._id,
        workspaceId: testWorkspace._id,
        role: "workspace-manager",
        createdBy: testUser._id,
      });

      console.log("✅ Created test workspace");
    } else {
      console.log("ℹ️  Test workspace already exists");
    }

    // Create default group statuses and importance
    const { GroupStatus, GroupImportance, Status } = require("../models");
    
    let taskGroupStatus = await GroupStatus.findOne({ name: "Default Task Status" });
    if (!taskGroupStatus) {
      taskGroupStatus = await GroupStatus.create({
        name: "Default Task Status",
        color: "#3b82f6",
        backgroundColor: "#dbeafe",
        createdBy: testUser._id,
      });
      console.log("✅ Created task group status");
    }

    // Create individual task statuses
    const taskStatuses = [
      { name: "To Do", color: "#6b7280", backgroundColor: "#f3f4f6", index: 0 },
      { name: "In Progress", color: "#3b82f6", backgroundColor: "#dbeafe", index: 1 },
      { name: "In Review", color: "#f59e0b", backgroundColor: "#fef3c7", index: 2 },
      { name: "Done", color: "#10b981", backgroundColor: "#d1fae5", index: 3 },
    ];

    for (const statusData of taskStatuses) {
      const existing = await Status.findOne({ 
        name: statusData.name,
        groupStatusId: taskGroupStatus._id 
      });
      
      if (!existing) {
        await Status.create({
          ...statusData,
          groupStatusId: taskGroupStatus._id,
          createdBy: testUser._id,
        });
        console.log(`✅ Created status: ${statusData.name}`);
      }
    }

    let projectGroupStatus = await GroupStatus.findOne({ name: "Default Project Status" });
    if (!projectGroupStatus) {
      projectGroupStatus = await GroupStatus.create({
        name: "Default Project Status",
        color: "#10b981",
        backgroundColor: "#d1fae5",
        createdBy: testUser._id,
      });
      console.log("✅ Created project group status");
    }

    let groupImportance = await GroupImportance.findOne({ name: "Default Importance" });
    if (!groupImportance) {
      groupImportance = await GroupImportance.create({
        name: "Default Importance",
        createdBy: testUser._id,
      });
      console.log("✅ Created importance group");
    }

    // Create test projects
    const projectNames = ["Mobile App", "Web Dashboard", "API Backend"];
    
    for (const projectName of projectNames) {
      let project = await Project.findOne({ 
        name: projectName,
        workSpaceId: testWorkspace._id 
      });

      if (!project) {
        project = await Project.create({
          name: projectName,
          description: `${projectName} project for testing`,
          workSpaceId: testWorkspace._id,
          taskGroupStatusId: taskGroupStatus._id,
          projectGroupStatusId: projectGroupStatus._id,
          groupImportanceId: groupImportance._id,
          createdBy: testUser._id,
        });

        // Add user as project member
        await ProjectMember.create({
          userId: testUser._id,
          projectId: project._id,
          role: "project-manager",
          createdBy: testUser._id,
        });

        // Create some test tasks
        const priorities = ["Low", "Medium", "High", "Highest"];

        for (let i = 0; i < 5; i++) {
          await Task.create({
            name: `${projectName} - Task ${i + 1}`,
            description: `Test task ${i + 1} for ${projectName}`,
            projectId: project._id,
            priority: priorities[i % priorities.length],
            assigneeId: testUser._id,
            createdBy: testUser._id,
          });
        }

        console.log(`✅ Created project: ${projectName} with 5 tasks`);
      } else {
        console.log(`ℹ️  Project already exists: ${projectName}`);
      }
    }

    console.log("\n🎉 Test data seeding completed!");
    console.log("\n📝 Login credentials:");
    console.log("   Email: test@example.com");
    console.log("   Password: password123");
    console.log("\n🌐 Access the app at: http://localhost:5173");
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding test data:", error);
    process.exit(1);
  }
}

seedTestData();
