import { useState, FC, useEffect, useCallback } from "react";
import axios from "axios";
import ActivityItem, { Activity } from "./ActivityItem";
import { GitPullRequest, Lightbulb, Loader } from "lucide-react";
import {
  useChangeEventStream,
  useWorkspaceStream,
  SSEProgress,
  WorkspaceNotification,
} from "@/hooks/useSSEStream";

type FilterType = "all" | "pull-request" | "suggest-only";

const FILTERS: {
  key: FilterType;
  label: string;
  icon: FC<{ className?: string }>;
}[] = [
  { key: "all", label: "All", icon: () => null },
  { key: "pull-request", label: "Pull Requests", icon: GitPullRequest },
  { key: "suggest-only", label: "Suggestions", icon: Lightbulb },
];

function RecentActivity({
  automationMode,
  workspaceId,
}: {
  automationMode: "pull-request" | "suggest-only";
  workspaceId: string;
}) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch initial change events
  useEffect(() => {
    const fetchChangeEvents = async () => {
      try {
        setLoading(true);
        const url = `/api/dashboard/change-events?workspaceId=${workspaceId}`;

        const response = await axios.get(url);
        setActivities(response.data.changeEvents);
        setError(null);
      } catch (err) {
        console.error("Error fetching change events:", err);
        setError("Failed to load change events");
        setActivities([]);
      } finally {
        setLoading(false);
      }
    };
    if (workspaceId) {
      fetchChangeEvents();
    } else {
      setLoading(false);
    }
  }, [workspaceId]);

  // Handle new change event notifications from workspace stream
  const handleNewChangeEvent = useCallback(
    ({ payload: notification }: WorkspaceNotification) => {
      // Only handle the specific new change event notification
      if (notification.type !== "new_change_event") return;

      const changeEventId = notification?.data?.changeEventId;
      if (!changeEventId) return;

      // Fetch the specific change event and add it if not already present
      (async () => {
        try {
          const res = await axios.get(
            `/api/dashboard/change-events/${changeEventId}`
          );
          // backend might return { changeEvent } or the change event directly
          const fetched = res.data?.changeEvent ?? res.data;
          if (!fetched || !fetched.id) return;

          setActivities((prev) => {
            // Update if exists, otherwise prepend
            if (prev.some((a) => a.id === fetched.id)) {
              return prev.map((a) =>
                a.id === fetched.id
                  ? { ...a, status: notification.data.status }
                  : a
              );
            }
            // Prepend the new event
            return [fetched, ...prev];
          });
        } catch (err) {
          console.error(
            `[RecentActivity] Failed to fetch change event ${changeEventId}:`,
            err
          );
        }
      })();
    },
    []
  );

  // Handle progress updates for a specific change event
  const handleProgressUpdate = useCallback(
    (changeEventId: string, progress: SSEProgress) => {
      console.log(progress);
      setActivities((prev) =>
        prev.map((activity) => {
          if (activity.id === changeEventId) {
            return {
              ...activity,
              summary: progress.message,
              status: progress.status as
                | "pending"
                | "processing"
                | "completed"
                | "failed",
              details: progress.details,
            };
          }
          return activity;
        })
      );
    },
    []
  );

  const handleRetry = useCallback((changeEventId: string) => {
    setActivities((prev) =>
      prev.map((activity) =>
        activity.id === changeEventId
          ? { ...activity, status: "pending" }
          : activity
      )
    );
  }, []);

  // Connect to workspace stream for new events
  useWorkspaceStream(workspaceId, handleNewChangeEvent, (err) =>
    console.error("[RecentActivity] Workspace stream error:", err)
  );

  // Filter activities based on selected filter
  const filteredActivities =
    activeFilter === "all"
      ? activities
      : activities.filter(
          (activity) => activity.automationMode === activeFilter
        );

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
        <h2 className="text-xl font-semibold text-white mb-4 sm:mb-0">
          Recent Activity
        </h2>
        <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 self-start sm:self-center">
          {FILTERS.map(({ key, label, icon: Icon }) =>
            key === "all" ? (
              <button
                key={key}
                onClick={() => setActiveFilter(key)}
                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                  activeFilter === key
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-slate-800"
                }`}
              >
                {label}
              </button>
            ) : (
              <button
                key={key}
                onClick={() => setActiveFilter(key)}
                className={`flex items-center gap-2 px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                  activeFilter === key
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            )
          )}
        </div>
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-lg">
        {loading ? (
          <div className="p-6 text-center flex items-center justify-center gap-2">
            <Loader className="w-4 h-4 animate-spin" />
            <p className="text-slate-400">Loading change events...</p>
          </div>
        ) : error ? (
          <div className="p-6 text-center">
            <p className="text-red-400">{error}</p>
          </div>
        ) : filteredActivities.length > 0 ? (
          filteredActivities.map((activity) => (
            <ActivityItemWithStream
              key={activity.id}
              activity={activity}
              onProgressUpdate={(progress) =>
                handleProgressUpdate(activity.id, progress)
              }
              onRetry={() => handleRetry(activity.id)}
            />
          ))
        ) : (
          <div className="p-6 text-center">
            <p className="text-slate-400">
              No activities found for this filter.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Wrapper component that manages SSE stream for an individual activity
 */
function ActivityItemWithStream({
  activity,
  onProgressUpdate,
  onRetry,
}: {
  activity: Activity;
  onProgressUpdate: (progress: SSEProgress) => void;
  onRetry: () => void;
}) {
  const shouldStream =
    activity.status === "pending" || activity.status === "processing";

  // Only subscribe to stream if item is pending or processing
  useChangeEventStream(
    shouldStream ? activity.id : null,
    onProgressUpdate,
    (err) => console.error(`Error on stream for ${activity.id}:`, err)
  );

  return <ActivityItem activity={activity} onRetry={onRetry} />;
}

export default RecentActivity;
