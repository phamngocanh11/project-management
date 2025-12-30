import client from "./client";
import type { User } from "../types";

interface CoordinatorResponse {
  success: boolean;
  data: any;
  error?: string;
}

export const coordinatorAPI = {
  // Get coordinators for a task
  getCoordinators: async (taskId: string): Promise<User[]> => {
    const { data } = await client.get<CoordinatorResponse>(
      `/api/tasks/${taskId}/coordinators`
    );
    // Transform coordinator data to User format
    const coordinators = data.data || [];
    return coordinators.map((coord: any) => {
      if (coord.userId && typeof coord.userId === 'object') {
        // userId is populated
        return {
          id: coord.userId._id?.toString() || coord.userId.id,
          email: coord.userId.email,
          userName: coord.userId.userName,
          firstName: coord.userId.firstName,
          lastName: coord.userId.lastName,
          avatarUrl: coord.userId.avatarUrl,
        };
      }
      // Return as is if already transformed
      return coord;
    });
  },

  // Add coordinator to task
  addCoordinator: async (taskId: string, userId: string): Promise<any> => {
    const { data } = await client.post<CoordinatorResponse>(
      `/api/tasks/${taskId}/coordinators`,
      { userId }
    );
    return data.data;
  },

  // Remove coordinator from task
  removeCoordinator: async (taskId: string, userId: string): Promise<void> => {
    await client.delete(`/api/tasks/${taskId}/coordinators/${userId}`);
  },

  // Reorder coordinators
  reorderCoordinators: async (
    taskId: string,
    coordinatorIds: string[]
  ): Promise<User[]> => {
    const { data } = await client.put<CoordinatorResponse>(
      `/api/tasks/${taskId}/coordinators/reorder`,
      { coordinatorIds }
    );
    return data.data || [];
  },
};
