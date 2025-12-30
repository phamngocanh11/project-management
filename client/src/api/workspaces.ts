import client from "./client";
import type { Workspace, Project } from "../types";

interface WorkspaceResponse {
  success: boolean;
  data: Workspace | Workspace[];
  error?: string;
}

interface WorkspaceWithProjects {
  id: string;
  name: string;
  description?: string;
  owner: any;
  members: any[];
  projects: Project[];
  createdAt: string;
}

export const workspaceAPI = {
  // Get all workspaces for current user
  getAll: async (): Promise<Workspace[]> => {
    const { data } = await client.get<WorkspaceResponse>("/api/workspaces");
    return Array.isArray(data.data) ? data.data : [data.data];
  },

  // Get workspace by ID with members and projects
  getById: async (id: string): Promise<WorkspaceWithProjects> => {
    const { data } = await client.get<WorkspaceResponse>(`/api/workspaces/${id}`);
    return data.data as WorkspaceWithProjects;
  },

  // Create new workspace
  create: async (payload: {
    name: string;
    description?: string;
  }): Promise<Workspace> => {
    const { data } = await client.post<WorkspaceResponse>("/api/workspaces", payload);
    return data.data as Workspace;
  },

  // Update workspace
  update: async (
    id: string,
    payload: {
      name?: string;
      description?: string;
    }
  ): Promise<Workspace> => {
    const { data } = await client.put<WorkspaceResponse>(`/api/workspaces/${id}`, payload);
    return data.data as Workspace;
  },

  // Delete workspace
  delete: async (id: string): Promise<void> => {
    await client.delete(`/api/workspaces/${id}`);
  },

  // Add member to workspace
  addMember: async (
    workspaceId: string,
    payload: {
      userId: string;
      role?: string;
      roleId?: string; // Keep for backward compatibility
    }
  ): Promise<void> => {
    await client.post(`/api/workspaces/${workspaceId}/members`, payload);
  },

  // Remove member from workspace
  removeMember: async (workspaceId: string, userId: string): Promise<void> => {
    await client.delete(`/api/workspaces/${workspaceId}/members/${userId}`);
  },
};

// Project API (nested under workspace)
export const projectAPI = {
  // Get projects by workspace
  getByWorkspace: async (workspaceId: string): Promise<Project[]> => {
    const { data } = await client.get(`/api/workspaces/${workspaceId}/projects`);
    return data.data || [];
  },

  // Get project by ID
  getById: async (projectId: string): Promise<Project> => {
    const { data } = await client.get(`/api/projects/${projectId}`);
    return data.data;
  },

  // Create project
  create: async (payload: {
    name: string;
    description?: string;
    workspaceId: string;
  }): Promise<Project> => {
    const { data } = await client.post("/api/projects", payload);
    return data.data;
  },

  // Update project
  update: async (
    projectId: string,
    payload: {
      name?: string;
      description?: string;
      status?: string;
    }
  ): Promise<Project> => {
    const { data } = await client.put(`/api/projects/${projectId}`, payload);
    return data.data;
  },

  // Delete project
  delete: async (projectId: string): Promise<void> => {
    await client.delete(`/api/projects/${projectId}`);
  },

  // Create sub-project
  createSubProject: async (
    parentProjectId: string,
    payload: {
      name: string;
      description?: string;
    }
  ): Promise<Project> => {
    const { data } = await client.post(
      `/api/projects/${parentProjectId}/subprojects`,
      payload
    );
    return data.data;
  },

  // Get sub-projects
  getSubProjects: async (parentProjectId: string): Promise<Project[]> => {
    const { data } = await client.get(
      `/api/projects/${parentProjectId}/subprojects`
    );
    return data.data || [];
  },

  // Add member to project
  addMember: async (
    projectId: string,
    payload: {
      userId: string;
      roleId?: string;
    }
  ): Promise<void> => {
    await client.post(`/api/projects/${projectId}/members`, payload);
  },

  // Remove member from project
  removeMember: async (projectId: string, userId: string): Promise<void> => {
    await client.delete(`/api/projects/${projectId}/members/${userId}`);
  },

  // Add comment to project
  addComment: async (projectId: string, content: string): Promise<any> => {
    const { data } = await client.post(`/api/projects/${projectId}/comments`, { content });
    return data.data;
  },

  // Get project tags
  getTags: async (projectId: string): Promise<any[]> => {
    const { data } = await client.get(`/api/projects/${projectId}/tags`);
    return data.data || [];
  },

  // Add tag to project
  addTag: async (projectId: string, payload: { name: string; color?: string; backgroundColor?: string }): Promise<any> => {
    const { data } = await client.post(`/api/projects/${projectId}/tags`, payload);
    return data.data;
  },

  // Remove tag from project
  removeTag: async (projectId: string, tagId: string): Promise<void> => {
    await client.delete(`/api/projects/${projectId}/tags/${tagId}`);
  },

  // Get status and importance groups
  getStatusAndImportanceGroups: async (projectId: string): Promise<any> => {
    const { data } = await client.get(`/api/projects/${projectId}/status-importance`);
    return data.data;
  },
};
