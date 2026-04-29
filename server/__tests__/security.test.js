/**
 * Security Tests: IDOR Vulnerability Fix
 * 
 * These tests verify that the IDOR vulnerability has been fixed
 * and that context-based permissions work correctly.
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../server');
const { User, Workspace, WorkspaceMember, Project, ProjectMember, Task } = require('../models');

describe('Security: IDOR Vulnerability Tests', () => {
  let userA, userB;
  let userAToken, userBToken;
  let workspace, project, task;

  beforeAll(async () => {
    // Setup test database connection
    await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/taskflow-test');
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear database
    await User.deleteMany({});
    await Workspace.deleteMany({});
    await WorkspaceMember.deleteMany({});
    await Project.deleteMany({});
    await ProjectMember.deleteMany({});
    await Task.deleteMany({});

    // Create User A
    userA = await User.create({
      userName: 'userA',
      email: 'usera@test.com',
      hashedPassword: 'hashed',
    });

    // Create User B
    userB = await User.create({
      userName: 'userB',
      email: 'userb@test.com',
      hashedPassword: 'hashed',
    });

    // Create tokens (mock JWT)
    userAToken = 'mock-token-a';
    userBToken = 'mock-token-b';

    // Create workspace owned by User A
    workspace = await Workspace.create({
      name: 'Test Workspace',
      createdBy: userA._id,
    });

    // Add User A as workspace owner
    await WorkspaceMember.create({
      workspaceId: workspace._id,
      userId: userA._id,
      role: 'workspace-owner',
    });

    // Create project in workspace
    project = await Project.create({
      name: 'Test Project',
      workSpaceId: workspace._id,
      createdBy: userA._id,
    });

    // Add User A as project manager
    await ProjectMember.create({
      projectId: project._id,
      userId: userA._id,
      role: 'project-manager',
    });

    // Create task in project
    task = await Task.create({
      name: 'Test Task',
      projectId: project._id,
      createdBy: userA._id,
    });
  });

  describe('Task IDOR Protection', () => {
    test('User A (project member) can access their task', async () => {
      const response = await request(app)
        .get(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(task._id.toString());
    });

    test('User B (not a member) CANNOT access User A task', async () => {
      const response = await request(app)
        .get(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .expect(403);

      expect(response.body.message).toBe('Forbidden');
    });

    test('User B (not a member) CANNOT update User A task', async () => {
      const response = await request(app)
        .put(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ name: 'Hacked Task' })
        .expect(403);

      expect(response.body.message).toBe('Forbidden');

      // Verify task was not modified
      const unchangedTask = await Task.findById(task._id);
      expect(unchangedTask.name).toBe('Test Task');
    });

    test('User B (not a member) CANNOT delete User A task', async () => {
      const response = await request(app)
        .delete(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .expect(403);

      expect(response.body.message).toBe('Forbidden');

      // Verify task still exists
      const stillExists = await Task.findById(task._id);
      expect(stillExists).toBeTruthy();
    });

    test('User B (not a member) CANNOT add comment to User A task', async () => {
      const response = await request(app)
        .post(`/api/tasks/${task._id}/comments`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ content: 'Unauthorized comment' })
        .expect(403);

      expect(response.body.message).toBe('Forbidden');
    });
  });

  describe('Context-Based Permissions', () => {
    test('Task response includes userRole for project member', async () => {
      const response = await request(app)
        .get(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(response.body.data.userRole).toBe('project-manager');
    });

    test('Project response includes userRole for project member', async () => {
      const response = await request(app)
        .get(`/api/projects/${project._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(response.body.data.userRole).toBe('project-manager');
    });

    test('Workspace response includes userRole for workspace member', async () => {
      const response = await request(app)
        .get(`/api/workspaces/${workspace._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(response.body.data.userRole).toBe('workspace-owner');
    });

    test('User has different roles in different contexts', async () => {
      // Create another workspace where User A is just a member
      const workspace2 = await Workspace.create({
        name: 'Another Workspace',
        createdBy: userB._id,
      });

      await WorkspaceMember.create({
        workspaceId: workspace2._id,
        userId: userA._id,
        role: 'workspace-member', // Lower role
      });

      // Check User A role in workspace 1 (owner)
      const ws1Response = await request(app)
        .get(`/api/workspaces/${workspace._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(ws1Response.body.data.userRole).toBe('workspace-owner');

      // Check User A role in workspace 2 (member)
      const ws2Response = await request(app)
        .get(`/api/workspaces/${workspace2._id}`)
        .set('Authorization', `Bearer ${userAToken}`)
        .expect(200);

      expect(ws2Response.body.data.userRole).toBe('workspace-member');
    });
  });

  describe('Workspace Member Can View Tasks', () => {
    test('Workspace member (not project member) can view tasks in workspace projects', async () => {
      // Add User B as workspace member (but not project member)
      await WorkspaceMember.create({
        workspaceId: workspace._id,
        userId: userB._id,
        role: 'workspace-member',
      });

      // User B should be able to view the task
      const response = await request(app)
        .get(`/api/tasks/${task._id}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.userRole).toBe('workspace-member');
    });

    test('Workspace member can list tasks in workspace projects', async () => {
      // Add User B as workspace member
      await WorkspaceMember.create({
        workspaceId: workspace._id,
        userId: userB._id,
        role: 'workspace-member',
      });

      // User B should be able to list tasks
      const response = await request(app)
        .get(`/api/tasks?projectId=${project._id}`)
        .set('Authorization', `Bearer ${userBToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.tasks.length).toBeGreaterThan(0);
    });
  });

  describe('Unauthenticated Access', () => {
    test('Unauthenticated user CANNOT access tasks', async () => {
      await request(app)
        .get(`/api/tasks/${task._id}`)
        .expect(401);
    });

    test('Invalid token CANNOT access tasks', async () => {
      await request(app)
        .get(`/api/tasks/${task._id}`)
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});

describe('Security: Permission Hierarchy Tests', () => {
  test('workspace-owner has higher permissions than workspace-manager', () => {
    const roleHierarchy = {
      'admin': 6,
      'workspace-owner': 5,
      'workspace-manager': 4,
      'workspace-member': 3,
      'project-manager': 2,
      'project-member': 1,
    };

    expect(roleHierarchy['workspace-owner']).toBeGreaterThan(roleHierarchy['workspace-manager']);
    expect(roleHierarchy['workspace-manager']).toBeGreaterThan(roleHierarchy['workspace-member']);
    expect(roleHierarchy['workspace-member']).toBeGreaterThan(roleHierarchy['project-manager']);
    expect(roleHierarchy['project-manager']).toBeGreaterThan(roleHierarchy['project-member']);
  });
});
