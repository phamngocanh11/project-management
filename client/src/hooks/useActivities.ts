import { useState, useEffect } from "react";
import { activitiesAPI } from "../api/activities";
import type { ActivityLog } from "../types";

export const useActivities = (limit: number = 20) => {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await activitiesAPI.getActivities(limit);
      setActivities(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch activities");
      console.error("Error fetching activities:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, [limit]);

  return {
    activities,
    loading,
    error,
    refetch: fetchActivities,
  };
};

