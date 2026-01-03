import React from "react";
import {
  GitPullRequest,
  Lightbulb,
  Loader,
  Icon as LucideIcon,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { FC, useState } from "react";
import ActivityDetails from "./ActivityDetails";
import axios from "axios";
import { toast } from "react-toastify";

export interface Activity {
  id: string;
  automationMode: "pull-request" | "suggest-only";
  title: string;
  summary: string;
  timestamp: string;
  status: "pending" | "processing" | "completed" | "failed";
  details: {
    codeChanges: {
      added: string[];
      modified: string[];
      deleted: string[];
    };
    potentiallyOutdatedDocs: string[];
    outdatedDocs: string[];
    pullRequestUrl?: string;
  };
}

const ICONS = {
  "pull-request": GitPullRequest,
  suggestion: Lightbulb,
};

const STATUS_STYLES = {
  pending: "text-slate-400",
  processing: "text-blue-400 animate-pulse",
  completed: "text-green-400",
  failed: "text-red-400",
};

// Helper to truncate long text for compact list items
const truncate = (text: string, length = 200) =>
  text && text.length > length ? text.slice(0, length) + "…" : text;

const ActivityItem: FC<{
  activity: Activity;
  onRetry?: () => void;
}> = ({ activity, onRetry }) => {
  const Icon =
    activity.automationMode === "pull-request"
      ? ICONS["pull-request"]
      : ICONS["suggestion"];
  const [isExpanded, setIsExpanded] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  // When pending or processing, the item should be non-expandable and show a loader
  const isLocked =
    activity.status === "pending" || activity.status === "processing";

  const handleRetry = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isRetrying) return;

    setIsRetrying(true);
    try {
      await axios.post(`/api/dashboard/change-events/${activity.id}`);
      toast.success("Retry started");
      if (onRetry) onRetry();
    } catch (error) {
      console.error("Error retrying activity:", error);
      toast.error("Failed to retry activity");
    } finally {
      setIsRetrying(false);
    }
  };

  // Whether this activity detected any outdated documentation files
  const hasOutdatedDocs =
    activity.details &&
    activity.details.outdatedDocs &&
    activity.details.outdatedDocs.length > 0;

  console.log(activity);
  return (
    <div className="border-b border-slate-800 last:border-b-0">
      <div
        className={`flex items-start gap-4 p-4 ${
          isLocked ? "cursor-default" : "cursor-pointer hover:bg-slate-800/50"
        } transition-colors`}
        onClick={() => {
          if (!isLocked) setIsExpanded(!isExpanded);
        }}
        aria-disabled={isLocked}
      >
        <div className="bg-slate-800 p-2 rounded-full">
          <Icon className="w-5 h-5 text-slate-400" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-white">{activity.title}</h4>
            <span className="text-xs text-slate-500 flex items-center gap-2">
              {activity.timestamp}
              {/* Show chevron when expandable, otherwise show a small loader */}
              {!isLocked ? (
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                />
              ) : (
                <Loader className="w-4 h-4 text-slate-400 animate-spin" />
              )}
            </span>
          </div>
          <p
            className="text-sm text-slate-400 mt-1"
            title={activity.summary}
            aria-label={activity.summary}
          >
            {truncate(activity.summary, 200)}
          </p>
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-medium capitalize ${
                  STATUS_STYLES[activity.status]
                }`}
              >
                {activity.status}
              </span>
              {activity.status === "failed" && (
                <button
                  onClick={handleRetry}
                  disabled={isRetrying}
                  className="flex items-center gap-1 cursor-pointer text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors disabled:opacity-50"
                  title="Retry processing"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isRetrying ? "animate-spin" : ""}`}
                  />
                  {isRetrying ? "Retrying..." : "Retry"}
                </button>
              )}
            </div>
            {/* Action Buttons: hidden while pending/processing or when no outdated docs detected */}
            {!isLocked && hasOutdatedDocs && (
              <div className="flex items-center gap-2">
                {activity.details.pullRequestUrl && (
                  <a
                    href={activity.details.pullRequestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3 py-1 rounded-md font-medium text-xs bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <GitPullRequest className="w-4 h-4 mr-1" />
                    View PR
                  </a>
                )}
                <button
                  className="inline-flex items-center px-3 py-1 rounded-md font-medium text-xs bg-slate-700 hover:bg-slate-600 text-white transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.location.href = `/diff/${activity.id}`;
                  }}
                >
                  <Lightbulb className="w-4 h-4 mr-1" />
                  View Suggestions
                </button>
              </div>
            )}
            {!isLocked && !hasOutdatedDocs && (
              <p className="text-xs text-slate-500">
                No documentation became outdated
              </p>
            )}
          </div>
        </div>
      </div>
      {isExpanded && !isLocked && <ActivityDetails activity={activity} />}
    </div>
  );
};

export default ActivityItem;
