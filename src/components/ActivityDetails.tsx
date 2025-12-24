import { FC } from "react";
import { Activity } from "./ActivityItem";
import { FileDiff, GitMerge, Github } from "lucide-react";
import Button from "./Button";
import { useRouter } from "next/router";

interface ActivityDetailsProps {
  activity: Activity;
}

const DiffViewer: FC<{ oldCode: string; newCode: string }> = ({
  oldCode,
  newCode,
}) => {
  // In a real app, you would use a library like react-diff-viewer
  return (
    <pre className="bg-slate-800 p-4 rounded-md text-sm overflow-x-auto">
      <code>
        <span className="text-red-400">- {oldCode}</span>
        <br />
        <span className="text-green-400">+ {newCode}</span>
      </code>
    </pre>
  );
};

const ActivityDetails: FC<ActivityDetailsProps> = ({ activity }) => {
  const router = useRouter();

  const handleViewSuggestions = () => {
    router.push(`/diff/${activity.id}`);
  };

  return (
    <div className="bg-slate-900/50 p-4 space-y-6">
      {/* Code Changes */}
      <div>
        <h5 className="font-semibold text-white mb-2">Detected Code Changes</h5>
        <div className="text-sm text-slate-400 space-y-1">
          {activity.details.codeChanges.added.length > 0 && (
            <p>
              <span className="text-green-400">Added:</span>{" "}
              {activity.details.codeChanges.added.join(", ")}
            </p>
          )}
          {activity.details.codeChanges.modified.length > 0 && (
            <p>
              <span className="text-yellow-400">Modified:</span>{" "}
              {activity.details.codeChanges.modified.join(", ")}
            </p>
          )}
          {activity.details.codeChanges.deleted.length > 0 && (
            <p>
              <span className="text-red-400">Deleted:</span>{" "}
              {activity.details.codeChanges.deleted.join(", ")}
            </p>
          )}
        </div>
      </div>

      {/* Outdated Documentation */}
      <div>
        <h5 className="font-semibold text-white mb-2">
          Outdated Documentation
        </h5>
        {activity.details.outdatedDocs &&
        activity.details.outdatedDocs.length > 0 ? (
          <p className="text-sm text-slate-400">
            {activity.details.outdatedDocs.join(", ")}
          </p>
        ) : (
          <p className="text-sm text-slate-400">
            No documentation files were detected as outdated for this change.
          </p>
        )}
      </div>

      {/* Documentation Issues */}
      <div>
        <h5 className="font-semibold text-white mb-2">Documentation Issues</h5>
        {activity.details.issues && activity.details.issues.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-800 text-slate-300">
                <tr>
                  <th className="p-2">Code Reference</th>
                  <th className="p-2">Documentation File</th>
                  <th className="p-2">Issue Summary</th>
                  <th className="p-2">Suggested Status</th>
                </tr>
              </thead>
              <tbody className="text-slate-400">
                {activity.details.issues.map((issue, index) => (
                  <tr key={index} className="border-b border-slate-800">
                    <td className="p-2 font-mono">{issue.codeReference}</td>
                    <td className="p-2 font-mono">{issue.docFile}</td>
                    <td className="p-2">{issue.issueSummary}</td>
                    <td className="p-2">{issue.suggestedStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            No documentation issues were detected.
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="pt-4 border-t border-slate-800">
        {/* Remove action buttons here, as they are now shown in ActivityItem */}
      </div>
    </div>
  );
};

export default ActivityDetails;
