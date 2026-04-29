import client from "./client";
import type { ActivityLog } from "../types";
import { unwrapApiResponse } from "./response";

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
    const activities = unwrapApiResponse<ActivityLog[]>(data, []);
    return activities.map((activity) => ({
      ...activity,
      timestamp: new Date(activity.timestamp),
    }));
  },
};

