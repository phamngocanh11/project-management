"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ProjectCard } from "../components/Workspace/ProjectCard";
import { CreateProjectModal } from "../components/Project/CreateProjectModal";
import { Plus, Search, ArrowLeft } from "lucide-react";
import type { Project } from "../types";
import { Protected } from "../components/Auth/Protected";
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
  const { canEditProject } = usePermissions();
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
    <div className="bg-linear-to-br from-background via-background to-primary/5">
      <div className="p-6 md:p-8">
          <div className="flex items-center gap-4 mb-8">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-surface rounded-lg transition-colors"
            >
              <ArrowLeft size={24} />
            </button>
            <div className="flex-1">
              <h1 className="text-4xl font-bold">All Projects</h1>
              <p className="text-muted-foreground text-lg mt-1">
                {projects.length} total projects
              </p>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 gradient-primary hover:opacity-90 text-background rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl"
            >
              <Plus size={20} />
              New Project
            </button>
          </div>

          <div className="mb-8">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground"
                size={20}
              />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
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
                <div className="text-center py-16">
                  <Search size={48} className="mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">
                    {projects.length === 0 ? "No projects yet" : "No projects found"}
                  </p>
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="inline-flex items-center gap-2 px-6 py-2 gradient-primary text-background rounded-lg font-semibold hover:opacity-90 transition-opacity"
                  >
                    <Plus size={20} />
                    Create First Project
                  </button>
                </div>
              )}
            </>
          )}
        </div>

      <CreateProjectModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreate}
        workspaceId={workspaceId}
      />
    </div>
  );
};
