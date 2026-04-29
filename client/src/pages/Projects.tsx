"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ProjectCard } from "../components/Workspace/ProjectCard";
import { CreateProjectModal } from "../components/Project/CreateProjectModal";
import { Plus, Search } from "lucide-react";
import type { Project } from "../types";
import { usePermissions } from "../hooks/usePermissions";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { projectAPI } from "../api/workspaces";

export const ProjectsPage: React.FC = () => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { workspaces } = useWorkspaces();

  // Fetch all projects from all workspaces
  useEffect(() => {
    const fetchAllProjects = async () => {
      if (workspaces.length === 0) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const allProjects: Project[] = [];
        for (const workspace of workspaces) {
          try {
            const workspaceProjects = await projectAPI.getByWorkspace(workspace.id);
            allProjects.push(...workspaceProjects);
          } catch (err) {
            console.error(`Failed to fetch projects for workspace ${workspace.id}:`, err);
          }
        }
        setProjects(allProjects);
      } catch (err) {
        console.error("Failed to fetch projects:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllProjects();
  }, [workspaces]);

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    try {
      await projectAPI.delete(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Failed to delete project:", err);
    }
  };

  const handleCreate = async (newProject: Omit<Project, "id" | "createdAt" | "members" | "tasks">) => {
    try {
      // Use first workspace if no specific workspace selected
      const targetWorkspaceId = workspaceId || workspaces[0]?.id;
      if (!targetWorkspaceId) {
        alert("Please create a workspace first");
        return;
      }

      const created = await projectAPI.create({
        name: newProject.name,
        description: newProject.description,
        workspaceId: targetWorkspaceId,
      });
      setProjects((prev) => [...prev, created]);
    } catch (err) {
      console.error("Failed to create project:", err);
    }
  };

  return (
    <div className="p-6 w-full space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4 min-w-0">
          <div className="relative w-full sm:w-96 max-w-full shrink-0">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
              aria-hidden
            />
            <input
              type="search"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white dark:bg-card border border-slate-200 dark:border-border rounded-lg text-slate-900 dark:text-foreground placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
          <p className="text-sm text-slate-500 dark:text-muted-foreground whitespace-nowrap shrink-0">
            {projects.length} total projects
            {searchTerm.trim() && filteredProjects.length !== projects.length
              ? ` · ${filteredProjects.length} shown`
              : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Plus size={18} />
          New Project
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onClick={() => navigate(`/projects/${project.id}`)}
                onDelete={() => handleDelete(project.id)}
              />
            ))}
          </div>

          {filteredProjects.length === 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card py-16 text-center shadow-sm">
              <Search size={48} className="mx-auto text-slate-300 dark:text-muted-foreground mb-4" />
              <p className="text-slate-600 dark:text-muted-foreground mb-4">
                {projects.length === 0 ? "No projects yet" : "No projects found"}
              </p>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Plus size={18} />
                Create First Project
              </button>
            </div>
          )}
        </>
      )}

      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreate}
        workspaceId={workspaceId}
      />
    </div>
  );
};
