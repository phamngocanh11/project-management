import type React from "react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { KanbanBoard } from "../components/Dashboard/KanbanBoard";
import { StatsCard } from "../components/Dashboard/StatsCard";
import { ActivityFeed } from "../components/Dashboard/ActivityFeed";
import { DashboardAnalytics } from "../components/Dashboard/DashboardAnalytics";
import { TaskDrawer, CreateTaskModal } from "../components/Task";
import {
  AdvancedFilters,
  type FilterConfig,
} from "../components/Search/AdvancedFilters";
import type { Task, Project, Workspace, ActivityLog } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useMyTasks } from "../hooks/useTasks";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { useActivities } from "../hooks/useActivities";
import { projectAPI } from "../api/workspaces";
import { taskAPI } from "../api/tasks";
import {
  Plus,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  Folder,
  Users,
  Calendar,
  ArrowRight,
} from "lucide-react";

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<FilterConfig>({});

  // Use real API hooks
  const { tasks, loading: tasksLoading } = useMyTasks();
  const { workspaces, loading: workspacesLoading } = useWorkspaces();
  const { activities, loading: activitiesLoading } = useActivities(20);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  // Fetch all projects from all workspaces
  useEffect(() => {
    const fetchAllProjects = async () => {
      if (workspaces.length === 0) {
        setProjectsLoading(false);
        return;
      }

      try {
        setProjectsLoading(true);
        const allProjects: Project[] = [];
        for (const workspace of workspaces) {
          try {
            const workspaceProjects = await projectAPI.getByWorkspace(
              workspace.id
            );
            allProjects.push(...workspaceProjects);
          } catch (err) {
            console.error(
              `Failed to fetch projects for workspace ${workspace.id}:`,
              err
            );
          }
        }
        setProjects(allProjects);
      } catch (err) {
        console.error("Failed to fetch projects:", err);
      } finally {
        setProjectsLoading(false);
      }
    };

    if (!workspacesLoading) {
      fetchAllProjects();
    }
  }, [workspaces, workspacesLoading]);

  // Filter tasks assigned to current user
  const myTasks = tasks.filter((task) => task.assignee?.id === user?.id);

  // Apply advanced filters
  const filteredTasks = myTasks.filter((task) => {
    if (
      filters.status &&
      filters.status.length > 0 &&
      !filters.status.includes(task.status)
    ) {
      return false;
    }
    if (
      filters.priority &&
      filters.priority.length > 0 &&
      task.priority &&
      !filters.priority.includes(task.priority)
    ) {
      return false;
    }
    if (filters.dueDate) {
      if (
        filters.dueDate.from &&
        task.dueDate &&
        new Date(task.dueDate) < new Date(filters.dueDate.from)
      ) {
        return false;
      }
      if (
        filters.dueDate.to &&
        task.dueDate &&
        new Date(task.dueDate) > new Date(filters.dueDate.to)
      ) {
        return false;
      }
    }
    return true;
  });

  const completedTasks = myTasks.filter((task) => task.status === "done");
  const inProgressTasks = myTasks.filter(
    (task) => task.status === "in-progress"
  );
  const overdueTasks = myTasks.filter(
    (task) =>
      task.dueDate &&
      new Date(task.dueDate) < new Date() &&
      task.status !== "done"
  );

  const handleApplyFilters = (newFilters: FilterConfig) => {
    setFilters(newFilters);
  };

  const handleStatusChange = async (
    taskId: string,
    newStatus: Task["status"]
  ) => {
    try {
      await taskAPI.update(taskId, { statusId: newStatus } as any);
      // Refetch tasks to get updated data
      window.location.reload(); // Simple refresh, can be improved with refetch
    } catch (error) {
      console.error("Failed to update task status:", error);
    }
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsDrawerOpen(true);
  };

  const handleTaskUpdate = async (taskId: string, updates: Partial<Task>) => {
    try {
      await taskAPI.update(taskId, updates as any);
      // Refetch tasks to get updated data
      window.location.reload(); // Simple refresh, can be improved with refetch
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  };

  const handleTaskDelete = async (taskId: string) => {
    try {
      await taskAPI.delete(taskId);
      // Refetch tasks to get updated data
      window.location.reload(); // Simple refresh, can be improved with refetch
    } catch (error) {
      console.error("Failed to delete task:", error);
    }
  };

  const handleCreateTask = async (
    newTask: Omit<Task, "id" | "createdAt" | "comments">
  ) => {
    try {
      await taskAPI.create({
        name: newTask.title,
        description: newTask.description,
        projectId: newTask.projectId,
        priority: newTask.priority?.toUpperCase() || "MEDIUM",
        startDate: newTask.dueDate ?? undefined,
        endDate: newTask.dueDate ?? undefined,
      });
      // Refetch tasks to get updated data
      window.location.reload(); // Simple refresh, can be improved with refetch
    } catch (error) {
      console.error("Failed to create task:", error);
    }
  };

  return (
    <>
      <div className="p-4 sm:p-6 md:p-8">
          {/* Header */}
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">
              Welcome back, {user?.firstName || user?.userName || "User"}!
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base md:text-lg">
              Here's what's happening with your projects today.
            </p>
          </div>

          {/* Analytics */}
          <DashboardAnalytics tasks={myTasks} />

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 md:mb-8">
            <StatsCard
              label="My Tasks"
              value={myTasks.length.toString()}
              icon={<CheckCircle size={24} />}
              trend="up"
              trendValue={`${completedTasks.length} done`}
              color="primary"
            />
            <StatsCard
              label="In Progress"
              value={inProgressTasks.length.toString()}
              icon={<Clock size={24} />}
              color="accent"
            />
            <StatsCard
              label="Overdue"
              value={overdueTasks.length.toString()}
              icon={<AlertCircle size={24} />}
              trend={overdueTasks.length > 0 ? "down" : undefined}
              color="error"
            />
            <StatsCard
              label="My Projects"
              value={projects.length.toString()}
              icon={<Folder size={24} />}
              color="success"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 mb-6 md:mb-8">
            {/* My Projects Widget */}
            <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <Folder size={24} className="text-primary" />
                  My Projects
                </h2>
                <button
                  onClick={() => navigate("/projects")}
                  className="text-sm text-primary hover:text-primary/80 font-semibold flex items-center gap-1 transition-colors"
                >
                  View all
                  <ArrowRight size={16} />
                </button>
              </div>

              {projectsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="space-y-4">
                  {projects.map((project) => {
                    const projectTasks = tasks.filter(
                      (task) => task.projectId === project.id
                    );
                    const completedCount = projectTasks.filter(
                      (task) => task.status === "done"
                    ).length;
                    const progress =
                      projectTasks.length > 0
                        ? Math.round(
                            (completedCount / projectTasks.length) * 100
                          )
                        : 0;

                    return (
                      <div
                        key={project.id}
                        onClick={() => navigate(`/projects/${project.id}`)}
                        className="p-4 bg-surface border border-border rounded-xl hover:border-primary/50 transition-all cursor-pointer group"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                              {project.name}
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              {project.description}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 text-xs font-semibold rounded-full ${
                              project.status === "active"
                                ? "bg-success/10 text-success"
                                : "bg-accent/10 text-accent"
                            }`}
                          >
                            {project.status}
                          </span>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                              <span>Progress</span>
                              <span className="font-semibold">{progress}%</span>
                            </div>
                            <div className="w-full bg-surface-light rounded-full h-2 overflow-hidden">
                              <div
                                className="h-full bg-linear-to-r from-primary to-accent transition-all duration-500"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            <span className="font-semibold text-foreground">
                              {completedCount}
                            </span>
                            /{projectTasks.length} tasks
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {projects.length === 0 && (
                    <div className="text-center py-12">
                      <Folder
                        size={48}
                        className="mx-auto text-muted-foreground mb-4"
                      />
                      <p className="text-muted-foreground mb-4">
                        No projects yet
                      </p>
                      <button
                        onClick={() => {
                          // Navigate to workspaces page to create workspace first
                          if (workspaces.length === 0) {
                            navigate("/workspaces");
                          } else {
                            navigate("/projects");
                          }
                        }}
                        className="px-4 py-2 gradient-primary text-background rounded-lg font-semibold hover:opacity-90 transition-opacity"
                      >
                        {workspaces.length === 0
                          ? "Create Workspace First"
                          : "Create Project"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recent Activities Widget */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <TrendingUp size={20} className="text-accent" />
                Recent Activities
              </h2>
              {activitiesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <ActivityFeed activities={activities} maxItems={5} />
              )}
            </div>
          </div>

          {/* My Tasks Section */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <CheckCircle size={24} className="text-primary" />
                My Tasks
                {Object.keys(filters).length > 0 && (
                  <span className="text-sm font-normal text-muted-foreground">
                    ({filteredTasks.length} filtered)
                  </span>
                )}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsFilterOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:border-primary transition-colors"
                >
                  <Filter size={18} />
                  Filters
                  {Object.keys(filters).length > 0 && (
                    <span className="w-5 h-5 bg-primary text-background text-xs font-bold rounded-full flex items-center justify-center">
                      {Object.keys(filters).length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => navigate("/my-tasks")}
                  className="text-sm text-primary hover:text-primary/80 font-semibold flex items-center gap-1 transition-colors"
                >
                  View all
                  <ArrowRight size={16} />
                </button>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 gradient-primary hover:opacity-90 text-background rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl"
                >
                  <Plus size={18} />
                  New Task
                </button>
              </div>
            </div>

            <KanbanBoard
              tasks={filteredTasks}
              onStatusChange={handleStatusChange}
              onTaskClick={handleTaskClick}
              onTaskUpdate={handleTaskUpdate}
            />
          </div>
        </div>

      {/* Task Drawer */}
      <TaskDrawer
        task={selectedTask}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onUpdate={handleTaskUpdate}
        onDelete={handleTaskDelete}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateTask}
        projectId="p1"
      />

      {/* Advanced Filters Modal */}
      <AdvancedFilters
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={handleApplyFilters}
        currentFilters={filters}
      />
    </>
  );
};
