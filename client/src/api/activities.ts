import client from "./client";
import type { ActivityLog } from "../types";

interface ActivitiesResponse {
  success: boolean;
  data: ActivityLog[];
  error?: string;
}

export const activitiesAPI = {
  // Get recent activities
  getActivities: async (limit: number = 20): Promise<ActivityLog[]> => {
    const { data } = await client.get<ActivitiesResponse>(
      `/api/activities?limit=${limit}`
    );
    return data.data.map((activity) => ({
      ...activity,
      timestamp: new Date(activity.timestamp),
    }));
  },
};

