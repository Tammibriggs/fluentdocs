import React from "react";
import {
  GitPullRequest,
  Lightbulb,
  Icon as LucideIcon,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { FC, useState } from "react";
import ActivityDetails from "./ActivityDetails";

export interface Activity {
  id: string;
  automationMode: "pull-request" | "suggest-only";
  title: string;
  description: string;
  timestamp: string;
  link?: string;
  status: "pending" | "processing" | "completed" | "failed";
  details: {
    codeChanges: {
      added: string[];
      modified: string[];
      deleted: string[];
    };
    outdatedDocs: string[];
    issues: {
      codeReference: string;
      docFile: string;
      issueSummary: string;
      suggestedStatus: string;
    }[];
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

const ActivityItem: FC<{
  activity: Activity;
}> = ({ activity }) => {
  const Icon =
    activity.automationMode === "pull-request"
      ? ICONS["pull-request"]
      : ICONS["suggestion"];
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="border-b border-slate-800 last:border-b-0">
      <div
        className="flex items-start gap-4 p-4 cursor-pointer hover:bg-slate-800/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="bg-slate-800 p-2 rounded-full">
          <Icon className="w-5 h-5 text-slate-400" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-white">{activity.title}</h4>
            <span className="text-xs text-slate-500 flex items-center gap-2">
              {activity.timestamp}
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">{activity.description}</p>
          <div className="flex items-center justify-between mt-2">
            <span
              className={`text-xs font-medium capitalize ${
                STATUS_STYLES[activity.status]
              }`}
            >
              {activity.status}
            </span>
            {/* Action Button: Show before expansion, based on automationMode */}
            {activity.automationMode === "pull-request" ? (
              <a
                href={activity.details.pullRequestUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-3 py-1 rounded-md font-medium text-xs bg-blue-600 hover:bg-blue-500 text-white shadow transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <GitPullRequest className="w-4 h-4 mr-1" />
                View Pull Request
              </a>
            ) : (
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
            )}
          </div>
        </div>
      </div>
      {isExpanded && <ActivityDetails activity={activity} />}
    </div>
  );
};

export default ActivityItem;
