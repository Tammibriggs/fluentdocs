import { useState, FC } from "react";
import ActivityItem, { Activity } from "./ActivityItem";
import { GitPullRequest, Lightbulb } from "lucide-react";

// Mock data for demonstration purposes
const MOCK_ACTIVITIES: Activity[] = [
  {
    id: "1",
    automationMode: "pull-request",
    title: "Docs: Update README.md",
    description: "AI-generated pull request to improve documentation clarity.",
    timestamp: "2 hours ago",
    link: "https://github.com/example/repo/pull/123",
    status: "completed",
    details: {
      codeChanges: {
        added: ["src/utils/newUtil.ts"],
        modified: ["src/components/Button.tsx", "README.md"],
        deleted: [],
      },
      outdatedDocs: ["docs/button-component.md", "docs/readme-guide.md"],
      issues: [
        {
          codeReference: "Button.tsx:L23",
          docFile: "docs/button-component.md",
          issueSummary: "New 'variant' prop not documented.",
          suggestedStatus: "Needs update",
        },
      ],
      pullRequestUrl: "https://github.com/example/repo/pull/123",
    },
  },
  {
    id: "2",
    automationMode: "suggest-only",
    title: "Suggest Edit for api.ts",
    description: "A new function `getUser` is missing documentation.",
    timestamp: "1 day ago",
    status: "pending",
    details: {
      codeChanges: {
        added: ["src/api/getUser.ts"],
        modified: [],
        deleted: [],
      },
      outdatedDocs: ["docs/api-reference.md"],
      issues: [
        {
          codeReference: "getUser.ts:L10",
          docFile: "docs/api-reference.md",
          issueSummary: "Function `getUser` is not documented.",
          suggestedStatus: "Missing section",
        },
      ],
    },
  },
  {
    id: "4",
    automationMode: "pull-request",
    title: "Docs: Add guide for new feature",
    description: "Created a new guide for the billing section.",
    timestamp: "4 days ago",
    link: "#",
    status: "completed",
    details: {
      codeChanges: {
        added: ["docs/billing.md"],
        modified: [],
        deleted: [],
      },
      outdatedDocs: [],
      issues: [],
      pullRequestUrl: "https://github.com/example/repo/pull/121",
    },
  },
];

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
}: {
  automationMode: "pull-request" | "suggest-only";
}) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");

  const filteredActivities =
    activeFilter === "all"
      ? MOCK_ACTIVITIES
      : MOCK_ACTIVITIES.filter(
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
        {filteredActivities.length > 0 ? (
          filteredActivities.map((activity) => (
            <ActivityItem key={activity.id} activity={activity} />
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

export default RecentActivity;
