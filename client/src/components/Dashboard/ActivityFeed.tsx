import type React from "react";
import type { ActivityLog } from "../../types";
import { User, FileText, CheckCircle, MessageSquare } from "lucide-react";

interface ActivityFeedProps {
  activities: ActivityLog[];
  maxItems?: number;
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
}) => {
  const displayedActivities = maxItems
    ? activities.slice(0, maxItems)
    : activities;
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
    <div className="p-6 bg-surface border border-border rounded-lg">
      <h3 className="font-semibold mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {activities.length === 0 ? (
          <p className="text-center text-gray-600 dark:text-gray-400 py-8">
            No recent activity
          </p>
        ) : (
          activities.slice(0, 8).map((activity) => {
            const IconComponent = activityIcons[activity.type];
            return (
              <div
                key={activity.id}
                className="flex items-start gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center bg-surface-light/20 shrink-0 ${
                    activityColors[activity.type]
                  }`}
                >
                  <IconComponent size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <span className="font-medium">{activity.user}</span>
                    <span className="text-gray-600 dark:text-gray-400">
                      {" "}
                      {activity.action}{" "}
                    </span>
                    <span className="font-medium text-primary">
                      {activity.target}
                    </span>
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    {formatTime(activity.timestamp)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
