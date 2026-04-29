import client from "./client";
import type { Task, Comment } from "../types";
import { unwrapApiResponse } from "./response";

interface TaskResponse {
  success: boolean;
  data: Task | Task[];
  error?: string;
  warnings?: Array<{
    type: string;
    message: string;
    severity: "warning" | "info";
    count?: number;
  }> | null;
}

interface TasksListResponse {
  success: boolean;
  data: {
    tasks: Task[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

interface MyTasksResponse {
  success: boolean;
  data: {
    assigned: Task[];
    coordinating: Task[];
  };
}

export const taskAPI = {
  // Get all tasks with filters
  getAll: async (filters?: {
    projectId?: string;
    assigneeId?: string;
    statusId?: string;
    priority?: string;
    page?: number;
    limit?: number;
  }): Promise<Task[]> => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value.toString());
      });
    }
    const { data } = await client.get<TasksListResponse>(
      `/api/tasks?${params}`,
    );
    const payload = unwrapApiResponse<{ tasks: Task[] }>(data, { tasks: [] });
    return payload.tasks || [];
  },

  // Get tasks by project
  getByProject: async (projectId: string): Promise<Task[]> => {
    const { data } = await client.get<TasksListResponse>(
      `/api/tasks?projectId=${projectId}`,
    );
    const payload = unwrapApiResponse<{ tasks: Task[] }>(data, { tasks: [] });
    return payload.tasks || [];
  },

  // Get my tasks (assigned to me)
  getMyTasks: async (): Promise<Task[]> => {
    const { data } = await client.get<MyTasksResponse>("/api/tasks/my-tasks");
    const payload = unwrapApiResponse<{
      assigned: Task[];
      coordinating: Task[];
    }>(data, {
      assigned: [],
      coordinating: [],
    });
    return [...payload.assigned, ...payload.coordinating];
  },

  // Get tasks created by me
  getCreatedByMe: async (): Promise<Task[]> => {
    const { data } = await client.get<TaskResponse>("/api/tasks/created-by-me");
    const payload = unwrapApiResponse<Task | Task[]>(data);
    return Array.isArray(payload) ? payload : payload ? [payload] : [];
  },

  // Get task by ID with full details
  getById: async (id: string): Promise<Task> => {
    const { data } = await client.get<TaskResponse>(`/api/tasks/${id}`);
    return unwrapApiResponse<Task>(data);
  },

  // Create new task
  create: async (payload: {
    name: string;
    description?: string;
    projectId: string;
    statusId?: string;
    assigneeId?: string;
    priority?: string;
    importanceId?: string;
    startDate?: string;
    endDate?: string;
    dueDate?: string | null; // Frontend uses dueDate, backend maps to endDate
    parentId?: string;
    coordinatorIds?: string[];
    tagIds?: string[];
  }): Promise<{ task: Task; warnings?: any[] }> => {
    const { data } = await client.post<TaskResponse>("/api/tasks", payload);
    // Return both task and warnings
    return {
      task: unwrapApiResponse<Task>(data),
      warnings: (data as any).warnings,
    };
  },

  // Update task
  update: async (
    id: string,
    payload: Partial<{
      name: string;
      description: string;
      statusId: string;
      assigneeId: string;
      priority: string;
      importanceId: string;
      progress: number;
      startDate: string;
      endDate: string;
      dueDate?: string | null; // Frontend uses dueDate, backend maps to endDate
    }>,
  ): Promise<{ task: Task; warnings?: any[] }> => {
    const { data } = await client.put<TaskResponse>(
      `/api/tasks/${id}`,
      payload,
    );
    // Return both task and warnings
    return {
      task: unwrapApiResponse<Task>(data),
      warnings: (data as any).warnings,
    };
  },

  // Delete task
  delete: async (id: string): Promise<void> => {
    await client.delete(`/api/tasks/${id}`);
  },

  // Add comment to task
  addComment: async (taskId: string, content: string): Promise<Comment> => {
    const { data } = await client.post(`/api/tasks/${taskId}/comments`, {
      content,
    });
    return unwrapApiResponse<any>(data);
  },

  // Get task tags
  getTags: async (taskId: string): Promise<any[]> => {
    const { data } = await client.get(`/api/tasks/${taskId}/tags`);
    return unwrapApiResponse<any[]>(data, []);
  },

  // Add tag to task
  addTag: async (
    taskId: string,
    payload: { name: string; color?: string; backgroundColor?: string },
  ): Promise<any> => {
    const { data } = await client.post(`/api/tasks/${taskId}/tags`, payload);
    return unwrapApiResponse<any>(data);
  },

  // Remove tag from task
  removeTag: async (taskId: string, tagId: string): Promise<void> => {
    await client.delete(`/api/tasks/${taskId}/tags/${tagId}`);
  },
};
