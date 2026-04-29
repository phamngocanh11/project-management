"use client";

import { useEffect, useState } from "react";
import type { FC } from "react";
import { useAuth } from "../hooks/useAuth";
import { profileAPI } from "../api/profile";
import { taskAPI } from "../api/tasks";
import { workspaceAPI } from "../api/workspaces";
import {
  User as UserIcon,
  Settings,
  Loader,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  Briefcase,
  Building2,
  Mail,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { Task, User } from "../types";
import { StatsCard } from "../components/Dashboard/StatsCard";
import { cn } from "../lib/utils";

interface ProfileStats {
  workspaces: number;
  assignedTasks: number;
  completedTasks: number;
  inProgressTasks: number;
}

function taskStatusBadge(status: Task["status"]): { label: string; className: string } {
  const map: Record<Task["status"], { label: string; className: string }> = {
    todo: {
      label: "To do",
      className: "bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-200",
    },
    "in-progress": {
      label: "In progress",
      className: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
    },
    "in-review": {
      label: "In review",
      className: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
    },
    done: {
      label: "Done",
      className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200",
    },
  };
  return map[status];
}

export const ProfilePage: FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [profileData, setProfileData] = useState<User | null>(null);
  const [stats, setStats] = useState<ProfileStats>({
    workspaces: 0,
    assignedTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
  });
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);

        const [profile, workspaces, tasks] = await Promise.all([
          profileAPI.getProfile(),
          workspaceAPI.getAll(),
          taskAPI.getMyTasks(),
        ]);

        const completedTasks = tasks.filter((task) => task.status === "done").length;
        const inProgressTasks = tasks.filter(
          (task) => task.status === "in-progress" || task.status === "in-review"
        ).length;

        setProfileData(profile);
        setStats({
          workspaces: workspaces.length,
          assignedTasks: tasks.length,
          completedTasks,
          inProgressTasks,
        });
        setRecentTasks(tasks.slice(0, 6));
      } catch (loadErr) {
        setError("Failed to load profile data.");
        console.error("Failed to load profile:", loadErr);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader className="animate-spin" size={32} />
      </div>
    );
  }

  const userData = profileData || user;
  const fullName =
    userData?.firstName && userData?.lastName
      ? `${userData.firstName} ${userData.lastName}`
      : userData?.name || userData?.userName || "User";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Cover + identity */}
      <div className="mb-8 overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50/90 via-white to-white shadow-sm dark:border-border dark:from-slate-900/40 dark:via-card dark:to-card">
        <div className="relative h-24 overflow-hidden sm:h-28">
          <div
            className="absolute inset-0 bg-gradient-to-r from-sky-100/90 via-indigo-50/80 to-slate-100/90 dark:from-sky-950/40 dark:via-indigo-950/30 dark:to-slate-900/50"
            aria-hidden
          />
          <div
            className="absolute inset-0 opacity-[0.12] dark:opacity-[0.08]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2394a3b8' fill-opacity='0.35'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
          />
        </div>

        <div className="relative px-5 pb-6 pt-0 sm:px-8">
          <div className="-mt-12 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-white bg-surface shadow-md dark:border-card">
                {userData?.avatarUrl && !avatarLoadFailed ? (
                  <img
                    src={userData.avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoadFailed(true)}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-primary/10">
                    <UserIcon size={40} className="text-primary" strokeWidth={1.5} />
                  </div>
                )}
              </div>
              <div className="pb-0.5 sm:pb-1">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-foreground sm:text-3xl">
                  {fullName}
                </h1>
                <p className="mt-1 text-sm text-slate-500 dark:text-muted-foreground">
                  {userData?.email}
                </p>
              </div>
            </div>

            <Link
              to="/settings"
              className={cn(
                "inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors",
                "hover:bg-slate-50 dark:border-slate-600 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800/80"
              )}
            >
              <Settings size={16} strokeWidth={1.5} />
              Edit Profile
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-error/20 bg-error/10 p-4 text-error">
          {error}
        </div>
      )}

      {/* 70% / 30% */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-10">
        <div className="space-y-6 lg:col-span-7">
          {/* Assigned tasks */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <ClipboardList size={20} className="text-primary" strokeWidth={1.5} />
              Assigned Tasks
            </h2>
            {recentTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">You have no assigned tasks yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTasks.map((task) => {
                  const badge = taskStatusBadge(task.status);
                  return (
                    <div
                      key={task.id}
                      className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-foreground">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Priority: {task.priority}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex w-fit shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                          badge.className
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Work summary — same card pattern as Dashboard StatsCard */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <CheckCircle2 size={20} className="text-primary" strokeWidth={1.5} />
              Work Summary
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StatsCard
                label="Total assigned"
                value={stats.assignedTasks}
                icon={<ClipboardList size={20} strokeWidth={1.5} />}
                color="primary"
              />
              <StatsCard
                label="Completed"
                value={stats.completedTasks}
                icon={<CheckCircle2 size={20} strokeWidth={1.5} />}
                color="success"
              />
              <StatsCard
                label="In progress"
                value={stats.inProgressTasks}
                icon={<Clock size={20} strokeWidth={1.5} />}
                color="warning"
              />
              <StatsCard
                label="Workspaces"
                value={stats.workspaces}
                icon={<FolderKanban size={20} strokeWidth={1.5} />}
                color="accent"
              />
            </div>
          </div>
        </div>

        {/* Profile details — 30% */}
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Profile details</h2>
            <div className="space-y-4 text-sm">
              <div>
                <p className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  <Mail size={14} strokeWidth={1.5} className="shrink-0" />
                  Email
                </p>
                <p className="font-medium text-slate-900 dark:text-foreground">{userData?.email}</p>
              </div>
              <div>
                <p className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  <Briefcase size={14} strokeWidth={1.5} className="shrink-0" />
                  Job title
                </p>
                <p className="font-medium text-slate-900 dark:text-foreground">
                  {userData?.jobTitle || "Not set"}
                </p>
              </div>
              <div>
                <p className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  <Building2 size={14} strokeWidth={1.5} className="shrink-0" />
                  Department
                </p>
                <p className="font-medium text-slate-900 dark:text-foreground">
                  {userData?.department || "Not set"}
                </p>
              </div>
              <div>
                <p className="mb-1 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  <FolderKanban size={14} strokeWidth={1.5} className="shrink-0" />
                  Member since
                </p>
                <p className="font-medium text-slate-900 dark:text-foreground">
                  {userData?.createdAt
                    ? new Date(userData.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A"}
                </p>
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500 dark:text-muted-foreground">
                  Bio
                </p>
                <p className="font-medium leading-relaxed text-slate-900 dark:text-foreground">
                  {userData?.bio || "No bio yet"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
