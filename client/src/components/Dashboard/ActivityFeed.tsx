import type React from "react";
import type { ActivityLog } from "../../types";
import { User, FileText, CheckCircle, MessageSquare } from "lucide-react";
import { cn } from "../../lib/utils";

interface ActivityFeedProps {
  activities: ActivityLog[];
  maxItems?: number;
  /** Tighter rows (e.g. Dashboard) */
  compact?: boolean;
}

const activityIcons = {
  "task-created": FileText,
  "task-completed": CheckCircle,
  "task-updated": FileText,
  comment: MessageSquare,
  "member-added": User,
};

const activityColors = {
  "task-created": "text-primary",
  "task-completed": "text-success",
  "task-updated": "text-accent",
  comment: "text-accent",
  "member-added": "text-warning",
};

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  activities,
  maxItems,
  compact = false,
}) => {
  const displayedActivities = maxItems
    ? activities.slice(0, maxItems)
    : activities;
  const rowGap = compact ? "space-y-3" : "space-y-4";
  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <div className={rowGap}>
      {displayedActivities.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">
          No recent activity
        </p>
      ) : (
        displayedActivities.map((activity) => {
          const IconComponent = activityIcons[activity.type];
          const initials = (() => {
            const u = activity.user?.trim() || "?";
            const parts = u.split(/\s+/).filter(Boolean);
            if (parts.length >= 2) {
              return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
            }
            return u.slice(0, 2).toUpperCase();
          })();
          return (
            <div
              key={activity.id}
              className={cn(
                "flex items-start gap-2.5 border-b border-border last:border-0 sm:gap-3",
                compact ? "pb-3 last:pb-0" : "pb-4 last:pb-0"
              )}
            >
              <div className="relative shrink-0">
                <div
                  className={cn(
                    "flex items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary",
                    compact
                      ? "h-8 w-8"
                      : "h-9 w-9 border border-border/60"
                  )}
                >
                  {initials}
                </div>
                <div
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border border-background bg-card shadow-sm",
                    compact ? "h-4 w-4" : "h-5 w-5",
                    activityColors[activity.type]
                  )}
                >
                  <IconComponent size={compact ? 9 : 10} />
                </div>
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className={compact ? "text-[13px] leading-snug" : "text-sm"}>
                  <span className="font-medium">{activity.user}</span>
                  <span className="text-muted-foreground"> {activity.action} </span>
                  <span className="font-medium text-primary">
                    {activity.target}
                  </span>
                </p>
                <p
                  className={cn(
                    "text-xs text-muted-foreground",
                    compact ? "mt-0.5" : "mt-1"
                  )}
                >
                  {formatTime(activity.timestamp)}
                </p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
