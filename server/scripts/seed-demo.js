/* eslint-disable no-console */
"use strict";

const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { connectToDatabase } = require("../configs/db");
const {
  User,
  Workspace,
  WorkspaceMember,
  Project,
  ProjectMember,
  Task,
  Comment,
  Notification,
  GroupStatus,
  Status,
  GroupImportance,
  Importance,
  Tag,
  TaskTag,
  TaskCoordinator,
} = require("../models");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const DEMO_PREFIX = "demo_";
const DEMO_EMAIL_DOMAIN = "demo.local";

const parseArgs = () => {
  const raw = process.argv.slice(2);
  const args = new Map();
  for (let i = 0; i < raw.length; i++) {
    const token = raw[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = raw[i + 1];
    if (!next || next.startsWith("--")) {
      args.set(key, true);
    } else {
      args.set(key, next);
      i++;
    }
  }
  return args;
};

const toInt = (value, fallback) => {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sampleSize = (arr, n) => {
  const copy = [...arr];
  const out = [];
  while (copy.length > 0 && out.length < n) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
};

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const randomSentence = () => {
  const starters = [
    "Update",
    "Refactor",
    "Fix",
    "Implement",
    "Review",
    "Design",
    "Plan",
    "Ship",
    "Polish",
  ];
  const subjects = [
    "dashboard widgets",
    "calendar conflicts",
    "workspace permissions",
    "task filters",
    "file upload flow",
    "notification delivery",
    "project settings",
    "tag management",
    "analytics charts",
    "API error handling",
  ];
  const details = [
    "to match the latest UX",
    "with better accessibility",
    "and improve performance",
    "to reduce edge-case bugs",
    "and add a proper empty state",
    "with improved loading states",
    "with stricter validation",
    "to avoid duplicates",
  ];
  return `${pick(starters)} ${pick(subjects)} ${pick(details)}.`;
};

const randomParagraph = (min = 2, max = 4) => {
  const count = min + Math.floor(Math.random() * (max - min + 1));
  return Array.from({ length: count }, () => randomSentence()).join(" ");
};

const main = async () => {
  const args = parseArgs();
  const reset = Boolean(args.get("reset"));

  const usersCount = toInt(args.get("users"), 18);
  const workspacesCount = toInt(args.get("workspaces"), 2);
  const projectsPerWorkspace = toInt(args.get("projectsPerWorkspace"), 3);
  const subProjectsPerParent = toInt(args.get("subProjectsPerParent"), 3);
  const tasksPerProject = toInt(args.get("tasksPerProject"), 18);
  const tasksPerSubProject = toInt(
    args.get("tasksPerSubProject"),
    Math.max(6, Math.floor(tasksPerProject / 2))
  );
  const commentsPerTaskMax = toInt(args.get("commentsPerTaskMax"), 4);
  const notificationsCount = toInt(args.get("notifications"), 120);

  await connectToDatabase();

  if (reset) {
    console.log("🧹 Resetting demo data…");
    const demoUserIds = await User.find({
      $or: [
        { userName: { $regex: `^${DEMO_PREFIX}` } },
        { email: { $regex: `@${DEMO_EMAIL_DOMAIN.replace(".", "\\.")}$` } },
      ],
    })
      .select("_id")
      .lean()
      .then((rows) => rows.map((r) => r._id));

    // Collect demo workspaces/projects/tasks based on createdBy being a demo user.
    const demoWorkspaceIds = await Workspace.find({ createdBy: { $in: demoUserIds } })
      .select("_id")
      .lean()
      .then((rows) => rows.map((r) => r._id));

    const demoProjectIds = await Project.find({
      $or: [{ createdBy: { $in: demoUserIds } }, { workSpaceId: { $in: demoWorkspaceIds } }],
    })
      .select("_id")
      .lean()
      .then((rows) => rows.map((r) => r._id));

    const demoTaskIds = await Task.find({
      $or: [{ createdBy: { $in: demoUserIds } }, { projectId: { $in: demoProjectIds } }],
    })
      .select("_id")
      .lean()
      .then((rows) => rows.map((r) => r._id));

    await Promise.allSettled([
      Comment.deleteMany({
        $or: [{ userId: { $in: demoUserIds } }, { entityId: { $in: [...demoTaskIds, ...demoProjectIds] } }],
      }),
      Notification.deleteMany({
        $or: [{ recipientId: { $in: demoUserIds } }, { actorId: { $in: demoUserIds } }],
      }),
      TaskCoordinator.deleteMany({ $or: [{ userId: { $in: demoUserIds } }, { taskId: { $in: demoTaskIds } }] }),
      TaskTag.deleteMany({ taskId: { $in: demoTaskIds } }),
      Task.deleteMany({ _id: { $in: demoTaskIds } }),
      ProjectMember.deleteMany({ $or: [{ userId: { $in: demoUserIds } }, { projectId: { $in: demoProjectIds } }] }),
      Project.deleteMany({ _id: { $in: demoProjectIds } }),
      WorkspaceMember.deleteMany({
        $or: [{ userId: { $in: demoUserIds } }, { workspaceId: { $in: demoWorkspaceIds } }],
      }),
      Workspace.deleteMany({ _id: { $in: demoWorkspaceIds } }),
      User.deleteMany({ _id: { $in: demoUserIds } }),
    ]);

    console.log("✅ Demo data reset complete.");
    await mongoose.connection.close();
    return;
  }

  console.log("🌱 Seeding demo data…");

  // 1) Ensure default groups + base statuses/importance exist.
  const sysUser = await (async () => {
    // Use an existing non-demo user as createdBy if present (so demo belongs to your real account),
    // otherwise create a demo admin.
    const existingReal = await User.findOne({
      userName: { $not: { $regex: `^${DEMO_PREFIX}` } },
    })
      .sort({ createdTime: 1 })
      .lean();
    if (existingReal) return existingReal;

    const hash = await bcrypt.hash("DemoPassword123!", 10);
    const demoAdmin = await User.create({
      userName: `${DEMO_PREFIX}admin`,
      email: `${DEMO_PREFIX}admin@${DEMO_EMAIL_DOMAIN}`,
      firstName: "Demo",
      lastName: "Admin",
      hashedPassword: hash,
    });
    return demoAdmin.toObject();
  })();

  const creatorId = sysUser._id ? sysUser._id : sysUser.id;

  const taskGroup = await GroupStatus.findOneAndUpdate(
    { name: "Default Task Status" },
    {
      $setOnInsert: {
        name: "Default Task Status",
        color: "#3b82f6",
        backgroundColor: "#dbeafe",
        createdBy: creatorId,
      },
    },
    { upsert: true, new: true }
  );

  const importanceGroup = await GroupImportance.findOneAndUpdate(
    { name: "Default Importance" },
    { $setOnInsert: { name: "Default Importance", createdBy: creatorId } },
    { upsert: true, new: true }
  );

  const ensureStatus = async (name, index, color, backgroundColor) => {
    return await Status.findOneAndUpdate(
      { groupStatusId: taskGroup._id, name },
      {
        $setOnInsert: {
          name,
          index,
          color,
          backgroundColor,
          groupStatusId: taskGroup._id,
          createdBy: creatorId,
        },
      },
      { upsert: true, new: true }
    );
  };

  const statusTodo = await ensureStatus("To Do", 0, "#64748b", "#f1f5f9");
  const statusInProgress = await ensureStatus("In Progress", 1, "#3b82f6", "#dbeafe");
  const statusInReview = await ensureStatus("In Review", 2, "#f59e0b", "#fef3c7");
  const statusDone = await ensureStatus("Done", 3, "#10b981", "#d1fae5");

  const ensureImportance = async (name, color, backgroundColor, description) => {
    return await Importance.findOneAndUpdate(
      { groupImportanceId: importanceGroup._id, name },
      {
        $setOnInsert: {
          name,
          color,
          backgroundColor,
          description,
          groupImportanceId: importanceGroup._id,
          createdBy: creatorId,
        },
      },
      { upsert: true, new: true }
    );
  };

  const impLow = await ensureImportance("Low", "#64748b", "#f1f5f9", "Low impact");
  const impMedium = await ensureImportance("Medium", "#3b82f6", "#dbeafe", "Normal impact");
  const impHigh = await ensureImportance("High", "#f59e0b", "#fef3c7", "High impact");
  const impCritical = await ensureImportance("Critical", "#ef4444", "#fee2e2", "Critical impact");

  // 2) Users
  const firstNames = ["Linh", "Minh", "Huy", "Trang", "Khanh", "An", "Phuong", "Bao", "Tuan", "Vy", "Nam", "Quyen"];
  const lastNames = ["Nguyen", "Tran", "Le", "Pham", "Hoang", "Vu", "Do", "Bui", "Dang", "Phan", "Ngo"];
  const departments = ["Engineering", "Design", "Product", "QA", "Marketing", "Operations"];
  const jobTitles = ["Engineer", "Designer", "PM", "QA", "Ops", "Lead"];

  const passwordHash = await bcrypt.hash("DemoPassword123!", 10);

  const demoUsers = [];
  for (let i = 0; i < usersCount; i++) {
    const fn = pick(firstNames);
    const ln = pick(lastNames);
    const base = `${DEMO_PREFIX}${slugify(`${fn}.${ln}`)}.${String(i + 1).padStart(2, "0")}`;
    const userName = base.slice(0, 28);
    const email = `${base}@${DEMO_EMAIL_DOMAIN}`;

    const doc = await User.findOneAndUpdate(
      { email },
      {
        $setOnInsert: {
          userName,
          email,
          firstName: fn,
          lastName: ln,
          hashedPassword: passwordHash,
          department: pick(departments),
          jobTitle: pick(jobTitles),
          bio: randomParagraph(1, 2),
          createdBy: creatorId,
        },
      },
      { upsert: true, new: true }
    );
    demoUsers.push(doc);
  }

  // Include sysUser as member/creator context
  const allUsers = [sysUser._id ? await User.findById(sysUser._id) : null, ...demoUsers].filter(Boolean);

  // 3) Tags pool
  const tagNames = [
    "frontend",
    "backend",
    "bug",
    "urgent",
    "research",
    "design",
    "qa",
    "performance",
    "refactor",
    "release",
    "docs",
    "security",
  ];
  const tags = [];
  for (const name of tagNames) {
    const t = await Tag.findOneAndUpdate(
      { name },
      { $setOnInsert: { name, createdBy: creatorId } },
      { upsert: true, new: true }
    );
    tags.push(t);
  }

  // Helper: pick a random date within last N days
  const randomDateWithinDays = (daysBack) => {
    const d = new Date();
    d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
    d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60), 0, 0);
    return d;
  };

  // 4) Workspaces + memberships
  const workspaces = [];
  for (let w = 0; w < workspacesCount; w++) {
    const workspace = await Workspace.create({
      name: `Workspace ${w + 1} — ${pick(["Product", "Engineering", "Design", "Ops"])}`,
      description: randomParagraph(1, 2),
      createdBy: creatorId,
      modifiedBy: creatorId,
    });
    workspaces.push(workspace);

    const members = sampleSize(demoUsers, Math.min(demoUsers.length, 10 + Math.floor(Math.random() * 8)));
    const owner = allUsers[0] || pick(demoUsers);
    const unique = new Map();
    unique.set(String(owner._id), { user: owner, role: "workspace-owner" });
    for (const m of members) unique.set(String(m._id), { user: m, role: "workspace-member" });

    const docs = Array.from(unique.values()).map((entry) => ({
      workspaceId: workspace._id,
      userId: entry.user._id,
      role: entry.role,
      createdBy: creatorId,
    }));
    await WorkspaceMember.insertMany(docs, { ordered: false }).catch(() => {});
  }

  // 5) Projects + project members
  const projects = [];
  for (const ws of workspaces) {
    for (let p = 0; p < projectsPerWorkspace; p++) {
      const project = await Project.create({
        name: `${pick(["TaskFlow", "Landing", "Mobile", "Infra", "Analytics", "Calendar"])} — ${p + 1}`,
        description: randomParagraph(1, 2),
        workSpaceId: ws._id,
        taskGroupStatusId: taskGroup._id,
        projectGroupStatusId: taskGroup._id,
        groupImportanceId: importanceGroup._id,
        createdBy: creatorId,
        modifiedBy: creatorId,
      });
      projects.push(project);

      const wsMembers = await WorkspaceMember.find({ workspaceId: ws._id })
        .select("userId")
        .lean();
      const wsUserIds = wsMembers.map((m) => m.userId);
      const pickedMembers = sampleSize(wsUserIds, Math.min(wsUserIds.length, 8 + Math.floor(Math.random() * 6)));
      const managerId = pick(pickedMembers);
      const pmDocs = [
        { projectId: project._id, userId: managerId, role: "project-manager", createdBy: creatorId },
        ...pickedMembers
          .filter((id) => String(id) !== String(managerId))
          .map((id) => ({ projectId: project._id, userId: id, role: "project-member", createdBy: creatorId })),
      ];
      await ProjectMember.insertMany(pmDocs, { ordered: false }).catch(() => {});
    }
  }

  // 5b) Sub-projects (nested under each root project)
  const subProjectLabels = [
    "Phase 1 — Foundation",
    "Phase 2 — Build",
    "Phase 3 — Ship",
    "Workstream — Frontend",
    "Workstream — Backend",
    "Workstream — QA",
  ];
  const subProjects = [];
  for (const parent of projects) {
    const n = Math.min(Math.max(0, subProjectsPerParent), subProjectLabels.length);
    for (let s = 0; s < n; s++) {
      const label = subProjectLabels[s];
      const sub = await Project.create({
        name: `${parent.name} · ${label}`,
        description: randomParagraph(1, 2),
        workSpaceId: parent.workSpaceId,
        parentId: parent._id,
        taskGroupStatusId: parent.taskGroupStatusId,
        projectGroupStatusId: parent.projectGroupStatusId,
        groupImportanceId: parent.groupImportanceId,
        createdBy: creatorId,
        modifiedBy: creatorId,
      });
      subProjects.push(sub);

      const parentMembers = await ProjectMember.find({ projectId: parent._id }).lean();
      if (parentMembers.length > 0) {
        const subPmDocs = parentMembers.map((row) => ({
          projectId: sub._id,
          userId: row.userId,
          role: row.role,
          createdBy: creatorId,
        }));
        await ProjectMember.insertMany(subPmDocs, { ordered: false }).catch(() => {});
      }
    }
  }

  const allProjectsForTasks = [...projects, ...subProjects];

  // 6) Tasks + coordinators/tags + comments
  const statuses = [statusTodo, statusInProgress, statusInReview, statusDone];
  const priorities = ["Low", "Medium", "High", "Highest"];
  const importances = [impLow, impMedium, impHigh, impCritical];

  const tasks = [];
  for (const project of allProjectsForTasks) {
    const taskBudget = project.parentId ? tasksPerSubProject : tasksPerProject;
    const projectMembers = await ProjectMember.find({ projectId: project._id })
      .select("userId role")
      .lean();
    const memberIds = projectMembers.map((m) => m.userId);
    for (let t = 0; t < taskBudget; t++) {
      const assigneeId = Math.random() < 0.9 ? pick(memberIds) : null;
      const status = pick(statuses);
      const priority = pick(priorities);
      const importance = pick(importances);

      // Spread tasks across the last 20 days to make charts/activity look real.
      const now = new Date();
      const start = new Date(now);
      start.setDate(start.getDate() - Math.floor(Math.random() * 20));
      const durationDays = Math.max(0, Math.floor(Math.random() * 6) - 1);
      const end = new Date(start);
      end.setDate(end.getDate() + durationDays);

      const task = await Task.create({
        name: `${randomSentence().replace(/\.$/, "")}`,
        description: randomParagraph(2, 4),
        projectId: project._id,
        statusId: status._id,
        assigneeId: assigneeId,
        priority,
        importanceId: importance._id,
        progress: status._id.equals(statusDone._id) ? 100 : Math.floor(Math.random() * 90),
        startDate: start,
        endDate: end,
        createdBy: creatorId,
        modifiedBy: creatorId,
      });
      tasks.push(task);

      // Make demo trend chart realistic:
      // spread created/modified times; and if task is Done, set modifiedTime within last 7 days.
      try {
        const createdTime = randomDateWithinDays(20);
        const modifiedTime =
          String(status._id) === String(statusDone._id)
            ? randomDateWithinDays(7)
            : randomDateWithinDays(20);
        await Task.updateOne(
          { _id: task._id },
          { $set: { createdTime, modifiedTime } }
        );
      } catch {
        // ignore
      }

      // Coordinators (0-2)
      const coordCount = Math.floor(Math.random() * 3);
      const coordIds = sampleSize(memberIds.filter((id) => String(id) !== String(assigneeId)), coordCount).map((x) => x);
      if (coordIds.length > 0) {
        const coordDocs = coordIds.map((uid, idx) => ({
          taskId: task._id,
          userId: uid,
          index: idx,
          createdBy: creatorId,
        }));
        await TaskCoordinator.insertMany(coordDocs, { ordered: false }).catch(() => {});
      }

      // Tags (0-3)
      const tagCount = Math.floor(Math.random() * 4);
      const pickedTags = sampleSize(tags, tagCount);
      if (pickedTags.length > 0) {
        const tagDocs = pickedTags.map((tg, idx) => ({
          taskId: task._id,
          tagId: tg._id,
          index: idx,
          createdBy: creatorId,
        }));
        await TaskTag.insertMany(tagDocs, { ordered: false }).catch(() => {});
      }

      // Comments (0..commentsPerTaskMax)
      const commentCount = Math.floor(Math.random() * (commentsPerTaskMax + 1));
      if (commentCount > 0) {
        const commenters = sampleSize(memberIds, Math.min(memberIds.length, commentCount + 1));
        const commentDocs = Array.from({ length: commentCount }).map((_, idx) => ({
          content:
            idx % 3 === 0
              ? `Looks good. ${randomSentence()}`
              : idx % 3 === 1
                ? `I think we should adjust scope: ${randomSentence()}`
                : `Blocking issue found. ${randomSentence()}`,
          userId: pick(commenters),
          entityType: "TASK",
          entityId: task._id,
          createdBy: creatorId,
        }));
        await Comment.insertMany(commentDocs, { ordered: false }).catch(() => {});
      }
    }
  }

  // 7) Project comments (a few)
  for (const project of allProjectsForTasks) {
    if (Math.random() < 0.6) {
      const projectMembers = await ProjectMember.find({ projectId: project._id }).select("userId").lean();
      const memberIds = projectMembers.map((m) => m.userId);
      const cCount = 1 + Math.floor(Math.random() * 3);
      const docs = Array.from({ length: cCount }).map(() => ({
        content: `Project note: ${randomParagraph(1, 2)}`,
        userId: pick(memberIds),
        entityType: "PROJECT",
        entityId: project._id,
        createdBy: creatorId,
      }));
      await Comment.insertMany(docs, { ordered: false }).catch(() => {});
    }
  }

  // 8) Notifications for activity feed realism
  const notifTypes = ["ASSIGN_TASK", "STATUS_CHANGE", "GENERAL", "MENTION_COMMENT"];
  for (let i = 0; i < notificationsCount; i++) {
    const task = pick(tasks);
    const project = allProjectsForTasks.find((p) => String(p._id) === String(task.projectId));
    const actor = pick(allUsers);
    const recipient = pick(allUsers);
    if (String(actor._id || actor.id) === String(recipient._id || recipient.id)) continue;

    const actorId = actor._id || actor.id;
    const recipientId = recipient._id || recipient.id;
    const type = pick(notifTypes);

    const cleanTaskName = task.name;
    const cleanProjectName = project ? project.name : "Project";
    const message =
      type === "ASSIGN_TASK"
        ? `${actor.userName} assigned you a task: "${cleanTaskName}"`
        : type === "STATUS_CHANGE"
          ? `${actor.userName} changed status: "${cleanTaskName}"`
          : type === "MENTION_COMMENT"
            ? `${actor.userName} mentioned you in: "${cleanTaskName}"`
            : `${actor.userName} updated project: "${cleanProjectName}"`;

    // Randomize time within last 7 days
    const createdTime = new Date();
    createdTime.setDate(createdTime.getDate() - Math.floor(Math.random() * 7));
    createdTime.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60), 0, 0);

    await Notification.create({
      message,
      type,
      recipientId,
      actorId,
      entityType: "TASK",
      entityId: task._id,
      isRead: Math.random() < 0.4,
      createdBy: actorId,
      createdTime,
      modifiedTime: createdTime,
    }).catch(() => {});
  }

  console.log("✅ Seed complete.");
  console.log(
    `Projects: ${projects.length} root + ${subProjects.length} sub-projects (subProjectsPerParent=${subProjectsPerParent}).`
  );
  console.log("Demo login users (password: DemoPassword123!):");
  console.log(`- ${DEMO_PREFIX}admin@${DEMO_EMAIL_DOMAIN} (if it was created)`);
  console.log(`- ${DEMO_PREFIX}*.@${DEMO_EMAIL_DOMAIN} (seeded users)`);

  await mongoose.connection.close();
};

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exitCode = 1;
  mongoose.connection.close().catch(() => {});
});

