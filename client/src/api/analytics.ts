import client from "./client";

export interface AnalyticsMetrics {
  tasksCompleted: {
    value: number;
    trend: number;
  };
  tasksInProgress: {
    value: number;
    trend: number;
  };
  activeMembers: {
    value: number;
    trend: number;
  };
  completionRate: {
    value: number;
    trend: number;
  };
}

export interface TrendDataPoint {
  date: string;
  dayName: string;
  completed: number;
}

export interface TaskByPriority {
  label: string;
  value: number;
  color: string;
}

export interface TeamMemberPerformance {
  userId: string;
  name: string;
  avatarUrl?: string;
  completed: number;
  inProgress: number;
  completionRate: number;
}

export interface AnalyticsData {
  metrics: AnalyticsMetrics;
  trendData: TrendDataPoint[];
  tasksByPriority: TaskByPriority[];
  teamPerformance: TeamMemberPerformance[];
}

interface AnalyticsResponse {
  success: boolean;
  data: AnalyticsData;
  error?: string;
}

export const analyticsAPI = {
  getAnalytics: async (params?: {
    timeRange?: "week" | "month" | "quarter";
    workspaceId?: string;
    projectId?: string;
  }): Promise<AnalyticsData> => {
    const queryParams = new URLSearchParams();
    if (params?.timeRange) queryParams.append("timeRange", params.timeRange);
    if (params?.workspaceId) queryParams.append("workspaceId", params.workspaceId);
    if (params?.projectId) queryParams.append("projectId", params.projectId);

    const { data } = await client.get<AnalyticsResponse>(
      `/api/analytics?${queryParams.toString()}`
    );
    return data.data;
  },
};

