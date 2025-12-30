"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { authAPI } from "../api/auth";
import {
  User as UserIcon,
  Settings,
  Loader,
  CheckSquare,
  FolderKanban,
  Target,
  Users,
  Award,
  TrendingUp,
  AlertCircle,
  BookOpen,
} from "lucide-react";

export const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await authAPI.getMe();
      setProfileData(data);
    } catch (error) {
      console.error("Failed to load profile:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader className="animate-spin" size={32} />
      </div>
    );
  }

  const userData = profileData || user;

  // Empty arrays - data can be fetched from API if needed
  const myTasks: any[] = [];
  const recentProjects: any[] = [];
  const collaborators: any[] = [];
  const goals: any[] = [];
  const certificates: any[] = [];

  return (
    <div className="max-w-7xl mx-auto p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-8">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-border bg-surface">
                {userData?.avatarUrl ? (
                  <img
                    src={userData.avatarUrl}
                    alt={userData.userName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/10">
                    <UserIcon size={40} className="text-primary" />
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-1">
                  {userData?.firstName && userData?.lastName
                    ? `${userData.firstName} ${userData.lastName}`
                    : userData?.userName || "User"}
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  {userData?.email}
                </p>
              </div>
            </div>
            <a
              href="/settings"
              className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-surface-hover transition-colors"
            >
              <Settings size={18} />
              Edit Profile
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* My Tasks */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <CheckSquare size={20} className="text-primary" />
                    My tasks
                  </h2>
                  <button className="text-sm text-primary hover:underline">
                    View all
                  </button>
                </div>
                <div className="space-y-3">
                  {myTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-3 p-3 bg-background rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-border"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{task.title}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {task.project}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* My Recent Projects */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <FolderKanban size={20} className="text-primary" />
                    My recent projects
                  </h2>
                  <button className="text-sm text-primary hover:underline">
                    View all
                  </button>
                </div>
                <div className="space-y-4">
                  {recentProjects.map((project) => (
                    <div
                      key={project.id}
                      className="p-4 bg-background rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-medium">{project.name}</p>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {project.progress}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${project.color} transition-all`}
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* My Goals */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    <Target size={20} className="text-primary" />
                    My goals
                  </h2>
                  <button className="text-sm text-primary hover:underline">
                    Add goal
                  </button>
                </div>
                {goals.length > 0 ? (
                  <div className="space-y-4">
                    {goals.map((goal) => (
                      <div
                        key={goal.id}
                        className="p-4 bg-background rounded-lg hover:bg-surface-hover transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{goal.title}</p>
                            {goal.status === "on-track" && (
                              <span className="text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full flex items-center gap-1">
                                <TrendingUp size={12} />
                                On track
                              </span>
                            )}
                            {goal.status === "at-risk" && (
                              <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 rounded-full flex items-center gap-1">
                                <AlertCircle size={12} />
                                At risk
                              </span>
                            )}
                          </div>
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {goal.progress}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${goal.color} transition-all`}
                            style={{ width: `${goal.progress}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-600 dark:text-gray-400 mb-2">
                      You don't own any goals yet
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-500">
                      Add a goal so the team can see what you hope to achieve.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Sidebar */}
            <div className="space-y-6">
              {/* Frequent Collaborators */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                  <Users size={20} className="text-primary" />
                  Frequent collaborators
                </h2>
                {collaborators.length > 0 ? (
                  <div className="space-y-3 mb-4">
                    {collaborators.map((collab) => (
                      <div
                        key={collab.id}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-background transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <UserIcon size={18} className="text-primary" />
                        </div>
                        <span className="text-sm font-medium">
                          {collab.name}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 mb-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      This space is for your frequent collaborators.
                    </p>
                  </div>
                )}
                <button className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors text-sm">
                  Invite teammates
                </button>
              </div>

              {/* Asana Academy */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                  <BookOpen size={20} className="text-primary" />
                  Asana Academy
                </h2>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold mb-3">Certificates</h3>
                    {certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-4 bg-background rounded-lg border border-border"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <p className="font-medium text-sm">{cert.name}</p>
                            <p className="text-xs text-gray-600 dark:text-gray-400">
                              {cert.courses} courses
                            </p>
                          </div>
                          <Award size={24} className="text-gray-400" />
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                          <span className="text-xs px-2 py-1 bg-gray-200 dark:bg-gray-700 rounded-full">
                            {cert.status === "not-started"
                              ? "Not started"
                              : cert.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold mb-2">Skills</h3>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                      Complete courses to earn skills
                    </p>
                    <button className="w-full px-4 py-2 border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm">
                      Browse courses
                    </button>
                  </div>
                </div>
              </div>

              {/* About */}
              <div className="bg-surface border border-border rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4">About</h2>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 mb-1">
                      Email
                    </p>
                    <p className="font-medium">{userData?.email}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 mb-1">
                      Member since
                    </p>
                    <p className="font-medium">
                      {userData?.createdAt
                        ? new Date(userData.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }
                          )
                        : "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
    </div>
  );
};
