"use client";

import { useMemo, useState } from "react";
import type { FC } from "react";
import { Link } from "react-router-dom";
import { Users, Loader } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useMyTasks } from "../hooks/useTasks";
import { useWorkspaces } from "../hooks/useWorkspaces";
import { normalizeMongoId } from "../utils/idUtils";
import type { User } from "../types";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";

const UserAvatar: FC<{ user: User; size?: number }> = ({ user, size = 40 }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const dimensionClass =
    size <= 32 ? "h-8 w-8" : size <= 44 ? "h-10 w-10" : "h-12 w-12";
  const initials =
    (user.firstName?.[0] && user.lastName?.[0]
      ? `${user.firstName[0]}${user.lastName[0]}`
      : user.userName?.[0]?.toUpperCase()) || "?";

  return (
    <div
      className={cn(
        "relative flex items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary",
        dimensionClass
      )}
    >
      {initials}
      {user.avatarUrl && !imageFailed && (
        <img
          src={user.avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full rounded-full object-cover"
          onError={() => setImageFailed(true)}
        />
      )}
    </div>
  );
};

export const PeoplePage: FC = () => {
  const { user } = useAuth();
  const { tasks, loading } = useMyTasks();
  const { workspaces } = useWorkspaces();

  const workspaceMembersHref = useMemo(() => {
    const w = workspaces[0];
    if (!w) return "/workspaces";
    const id = normalizeMongoId(w.id) ?? w.id;
    return `/workspaces/${id}?tab=members`;
  }, [workspaces]);

  const collaborators = useMemo(() => {
    const map = new Map<string, { user: User; count: number }>();
    if (!user?.id) return [];
    const currentUserId = user.id;
    const myTasks = tasks.filter((task) => task.assignee?.id === currentUserId);

    for (const task of myTasks) {
      const participants: User[] = [];
      if (task.assignee) participants.push(task.assignee);
      if (Array.isArray(task.coordinators)) participants.push(...task.coordinators);
      const seenInTask = new Set<string>();
      for (const participant of participants) {
        if (!participant?.id) continue;
        if (participant.id === currentUserId) continue;
        if (seenInTask.has(participant.id)) continue;
        seenInTask.add(participant.id);
        const prev = map.get(participant.id);
        if (prev) prev.count += 1;
        else map.set(participant.id, { user: participant, count: 1 });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [tasks, user?.id]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          People
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Everyone you collaborate with on your assigned tasks
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : collaborators.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-card p-10 text-center dark:border-slate-800">
          <Users className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">
            No collaborators yet — when others appear on your tasks, they show up here.
          </p>
          <Button className="mt-4" variant="secondary" asChild>
            <Link to={workspaceMembersHref}>Invite teammates</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-card shadow-sm dark:border-slate-800 dark:shadow-2xl dark:shadow-indigo-500/5">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {collaborators.map(({ user: u, count }) => {
              const displayName =
                u.firstName && u.lastName
                  ? `${u.firstName} ${u.lastName}`
                  : u.userName;
              return (
                <li key={u.id}>
                  <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
                    <UserAvatar user={u} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900 dark:text-slate-50">
                        {displayName}
                      </p>
                      <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                        {u.email || "—"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {count} shared task{count === 1 ? "" : "s"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
