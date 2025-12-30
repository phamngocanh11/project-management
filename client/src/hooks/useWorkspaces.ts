import { useState, useEffect } from "react";
import React from "react";
import { workspaceAPI, projectAPI } from "../api/workspaces";
import type { Workspace, Project } from "../types";

export const useWorkspaces = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await workspaceAPI.getAll();
      setWorkspaces(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch workspaces");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const createWorkspace = async (payload: { name: string; description?: string }) => {
    try {
      const newWorkspace = await workspaceAPI.create(payload);
      setWorkspaces((prev) => [newWorkspace, ...prev]);
      return newWorkspace;
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || "Failed to create workspace";
      console.error("Create workspace error:", err);
      throw new Error(errorMessage);
    }
  };

  const updateWorkspace = async (
    id: string,
    updates: { name?: string; description?: string }
  ) => {
    try {
      const updated = await workspaceAPI.update(id, updates);
      setWorkspaces((prev) =>
        prev.map((ws) => (ws.id === id ? { ...ws, ...updated } : ws))
      );
      return updated;
    } catch (err) {
      throw err;
    }
  };

  const deleteWorkspace = async (id: string) => {
    try {
      await workspaceAPI.delete(id);
      setWorkspaces((prev) => prev.filter((ws) => ws.id !== id));
    } catch (err) {
      throw err;
    }
  };

  return {
    workspaces,
    loading,
    error,
    refetch: fetchWorkspaces,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
  };
};

export const useWorkspace = (id: string) => {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWorkspace = async () => {
    if (!id || id.trim() === "") {
      setLoading(false);
      setError("Workspace ID is required");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await workspaceAPI.getById(id);
      setWorkspace(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch workspace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id && id.trim() !== "") {
      fetchWorkspace();
    } else {
      setLoading(false);
      setWorkspace(null);
      setError("Workspace ID is required");
    }
  }, [id]);

  return {
    workspace,
    loading,
    error,
    refetch: fetchWorkspace,
  };
};

export const useProjects = (workspaceId?: string) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = async () => {
    if (!workspaceId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await projectAPI.getByWorkspace(workspaceId);
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [workspaceId]);

  const createProject = async (payload: {
    name: string;
    description?: string;
    workspaceId: string;
  }) => {
    try {
      const newProject = await projectAPI.create(payload);
      setProjects((prev) => [newProject, ...prev]);
      return newProject;
    } catch (err) {
      throw err;
    }
  };

  const updateProject = async (
    id: string,
    updates: { name?: string; description?: string; status?: string }
  ) => {
    try {
      const updated = await projectAPI.update(id, updates);
      setProjects((prev) =>
        prev.map((proj) => (proj.id === id ? { ...proj, ...updated } : proj))
      );
      return updated;
    } catch (err) {
      throw err;
    }
  };

  const deleteProject = async (id: string) => {
    try {
      await projectAPI.delete(id);
      setProjects((prev) => prev.filter((proj) => proj.id !== id));
    } catch (err) {
      throw err;
    }
  };

  return {
    projects,
    loading,
    error,
    refetch: fetchProjects,
    createProject,
    updateProject,
    deleteProject,
  };
};

export const useProject = (id: string | undefined) => {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProject = async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await projectAPI.getById(id);
      setProject(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch project");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, [id]);

  const updateProject = async (
    updates: { name?: string; description?: string; status?: string }
  ) => {
    if (!id) return;
    try {
      const updated = await projectAPI.update(id, updates);
      setProject((prev) => (prev ? { ...prev, ...updated } : null));
      return updated;
    } catch (err) {
      throw err;
    }
  };

  const deleteProject = async () => {
    if (!id) return;
    try {
      await projectAPI.delete(id);
      setProject(null);
    } catch (err) {
      throw err;
    }
  };

  return {
    project,
    loading,
    error,
    refetch: fetchProject,
    updateProject,
    deleteProject,
  };
};

export const useSubProjects = (parentProjectId: string | undefined) => {
  const [subProjects, setSubProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSubProjects = React.useCallback(async () => {
    if (!parentProjectId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await projectAPI.getSubProjects(parentProjectId);
      setSubProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch sub-projects");
    } finally {
      setLoading(false);
    }
  }, [parentProjectId]);

  useEffect(() => {
    fetchSubProjects();
  }, [fetchSubProjects]);

  const createSubProject = async (payload: {
    name: string;
    description?: string;
  }) => {
    if (!parentProjectId) return;
    try {
      const newSubProject = await projectAPI.createSubProject(parentProjectId, payload);
      setSubProjects((prev) => [newSubProject, ...prev]);
      return newSubProject;
    } catch (err) {
      throw err;
    }
  };

  return {
    subProjects,
    loading,
    error,
    refetch: fetchSubProjects,
    createSubProject,
  };
};