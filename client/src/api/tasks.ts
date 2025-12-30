import client from "./client"
import type { Task } from "../types"

interface TaskResponse {
  success: boolean
  data: Task | Task[]
  error?: string
}

interface TasksListResponse {
  success: boolean
  data: {
    tasks: Task[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

interface MyTasksResponse {
  success: boolean
  data: {
    assigned: Task[]
    coordinating: Task[]
  }
}

export const taskAPI = {
  // Get all tasks with filters
  getAll: async (filters?: {
    projectId?: string
    assigneeId?: string
    statusId?: string
    priority?: string
    page?: number
    limit?: number
  }): Promise<Task[]> => {
    const params = new URLSearchParams()
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value.toString())
      })
    }
    const { data } = await client.get<TasksListResponse>(`/api/tasks?${params}`)
    return data.data.tasks
  },

  // Get tasks by project
  getByProject: async (projectId: string): Promise<Task[]> => {
    const { data } = await client.get<TasksListResponse>(`/api/tasks?projectId=${projectId}`)
    return data.data.tasks
  },

  // Get my tasks (assigned to me)
  getMyTasks: async (): Promise<Task[]> => {
    const { data } = await client.get<MyTasksResponse>("/api/tasks/my-tasks")
    return [...data.data.assigned, ...data.data.coordinating]
  },

  // Get tasks created by me
  getCreatedByMe: async (): Promise<Task[]> => {
    const { data } = await client.get<TaskResponse>("/api/tasks/created-by-me")
    return Array.isArray(data.data) ? data.data : [data.data]
  },

  // Get task by ID with full details
  getById: async (id: string): Promise<Task> => {
    const { data } = await client.get<TaskResponse>(`/api/tasks/${id}`)
    return data.data as Task
  },

  // Create new task
  create: async (payload: {
    name: string
    description?: string
    projectId: string
    statusId?: string
    assigneeId?: string
    priority?: string
    importanceId?: string
    startDate?: string
    endDate?: string
    dueDate?: string // Frontend uses dueDate, backend maps to endDate
    parentId?: string
    coordinatorIds?: string[]
    tagIds?: string[]
  }): Promise<Task> => {
    const { data } = await client.post<TaskResponse>("/api/tasks", payload)
    return data.data as Task
  },

  // Update task
  update: async (id: string, payload: Partial<{
    name: string
    description: string
    statusId: string
    assigneeId: string
    priority: string
    importanceId: string
    progress: number
    startDate: string
    endDate: string
    dueDate?: string // Frontend uses dueDate, backend maps to endDate
  }>): Promise<Task> => {
    const { data } = await client.put<TaskResponse>(`/api/tasks/${id}`, payload)
    return data.data as Task
  },

  // Delete task
  delete: async (id: string): Promise<void> => {
    await client.delete(`/api/tasks/${id}`)
  },

  // Add comment to task
  addComment: async (taskId: string, content: string): Promise<Comment> => {
    const { data } = await client.post(`/api/tasks/${taskId}/comments`, { content })
    return data.data
  },

  // Get task tags
  getTags: async (taskId: string): Promise<any[]> => {
    const { data } = await client.get(`/api/tasks/${taskId}/tags`)
    return data.data || []
  },

  // Add tag to task
  addTag: async (taskId: string, payload: { name: string; color?: string; backgroundColor?: string }): Promise<any> => {
    const { data } = await client.post(`/api/tasks/${taskId}/tags`, payload)
    return data.data
  },

  // Remove tag from task
  removeTag: async (taskId: string, tagId: string): Promise<void> => {
    await client.delete(`/api/tasks/${taskId}/tags/${tagId}`)
  },
}
