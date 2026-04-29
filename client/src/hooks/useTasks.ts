import { useState, useEffect } from "react";
import { taskAPI } from "../api/tasks";
import type { Task } from "../types";

export const useTasks = (filters?: {
  projectId?: string;
  assigneeId?: string;
}) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskAPI.getAll(filters);
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [filters?.projectId, filters?.assigneeId]);

  const createTask = async (payload: Parameters<typeof taskAPI.create>[0]) => {
    try {
      const result = await taskAPI.create(payload);
      setTasks((prev) => [result.task, ...prev]);
      return result; // Return both task and warnings
    } catch (err) {
      throw err;
    }
  };

  const updateTask = async (
    id: string,
    updates: Parameters<typeof taskAPI.update>[1],
  ) => {
    try {
      const result = await taskAPI.update(id, updates);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id ? { ...task, ...result.task } : task,
        ),
      );
      return result; // Return both task and warnings
    } catch (err) {
      throw err;
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await taskAPI.delete(id);
      setTasks((prev) => prev.filter((task) => task.id !== id));
    } catch (err) {
      throw err;
    }
  };

  return {
    tasks,
    loading,
    error,
    refetch: fetchTasks,
    createTask,
    updateTask,
    deleteTask,
  };
};

export const useMyTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskAPI.getMyTasks();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return {
    tasks,
    loading,
    error,
    refetch: fetchTasks,
  };
};

export const useCreatedByMeTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskAPI.getCreatedByMe();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return {
    tasks,
    loading,
    error,
    refetch: fetchTasks,
  };
};

export const useTask = (id: string) => {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTask = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskAPI.getById(id);
      setTask(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch task");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchTask();
    }
  }, [id]);

  return {
    task,
    loading,
    error,
    refetch: fetchTask,
  };
};
