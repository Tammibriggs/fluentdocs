import { FC } from "react";
import { Activity } from "./ActivityItem";
import {
  FileDiff,
  GitMerge,
  Github,
  FileText,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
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
    <div className="bg-slate-900/50 p-6 space-y-8 border-t border-slate-800/50">
      {/* Code Changes */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <GitMerge className="w-4 h-4 text-blue-400" />
          <h5 className="font-semibold text-slate-200">
            Detected Code Changes
          </h5>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {activity.details.codeChanges.added.length > 0 && (
            <div className="bg-slate-800/40 p-3 rounded-lg border border-green-500/20">
              <span className="text-xs font-bold text-green-400 uppercase tracking-wider block mb-2">
                Added
              </span>
              <div className="flex flex-wrap gap-2">
                {activity.details.codeChanges.added.map((file) => (
                  <code
                    key={file}
                    className="text-xs bg-slate-900 px-2 py-1 rounded text-slate-300 border border-slate-700"
                  >
                    {file}
                  </code>
                ))}
              </div>
            </div>
          )}
          {activity.details.codeChanges.modified.length > 0 && (
            <div className="bg-slate-800/40 p-3 rounded-lg border border-yellow-500/20">
              <span className="text-xs font-bold text-yellow-400 uppercase tracking-wider block mb-2">
                Modified
              </span>
              <div className="flex flex-wrap gap-2">
                {activity.details.codeChanges.modified.map((file) => (
                  <code
                    key={file}
                    className="text-xs bg-slate-900 px-2 py-1 rounded text-slate-300 border border-slate-700"
                  >
                    {file}
                  </code>
                ))}
              </div>
            </div>
          )}
          {activity.details.codeChanges.deleted.length > 0 && (
            <div className="bg-slate-800/40 p-3 rounded-lg border border-red-500/20">
              <span className="text-xs font-bold text-red-400 uppercase tracking-wider block mb-2">
                Deleted
              </span>
              <div className="flex flex-wrap gap-2">
                {activity.details.codeChanges.deleted.map((file) => (
                  <code
                    key={file}
                    className="text-xs bg-slate-900 px-2 py-1 rounded text-slate-300 border border-slate-700"
                  >
                    {file}
                  </code>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Documentation Analysis */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Potentially Outdated */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <h5 className="font-semibold text-slate-200">
              Potentially Outdated
            </h5>
          </div>
          <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden">
            {activity.details.potentiallyOutdatedDocs &&
            activity.details.potentiallyOutdatedDocs.length > 0 ? (
              <ul className="divide-y divide-slate-700/50">
                {activity.details.potentiallyOutdatedDocs.map((doc) => (
                  <li
                    key={doc}
                    className="p-3 flex items-center gap-3 group hover:bg-slate-800/50 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-slate-500 group-hover:text-slate-400" />
                    <span
                      className="text-sm font-mono text-slate-300 truncate"
                      title={doc}
                    >
                      {doc}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-center">
                <p className="text-sm text-slate-500 italic">
                  No potential matches found.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Verified Outdated */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-400" />
            <h5 className="font-semibold text-slate-200">
              Verified Outdated (AI)
            </h5>
          </div>
          <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden">
            {activity.details.outdatedDocs &&
            activity.details.outdatedDocs.length > 0 ? (
              <ul className="divide-y divide-slate-700/50">
                {activity.details.outdatedDocs.map((doc) => (
                  <li
                    key={doc}
                    className="p-3 flex items-center gap-3 group hover:bg-slate-800/50 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-green-500/70 group-hover:text-green-400" />
                    <span
                      className="text-sm font-mono text-slate-200 truncate"
                      title={doc}
                    >
                      {doc}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-center">
                <p className="text-sm text-slate-500 italic">
                  No files verified as outdated.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Documentation Issues Table */}
      {activity.details.issues && activity.details.issues.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <FileDiff className="w-4 h-4 text-purple-400" />
            <h5 className="font-semibold text-slate-200">Detailed Issues</h5>
          </div>
          <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 overflow-hidden">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-800/80 text-slate-400 border-b border-slate-700/50">
                  <th className="p-4 font-medium">Reference</th>
                  <th className="p-4 font-medium">File</th>
                  <th className="p-4 font-medium">Issue</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {activity.details.issues.map((issue, index) => (
                  <tr
                    key={index}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="p-4">
                      <code className="text-xs bg-slate-900 px-2 py-1 rounded text-blue-300 border border-slate-700">
                        {issue.codeReference}
                      </code>
                    </td>
                    <td className="p-4 font-mono text-slate-300 text-xs">
                      {issue.docFile}
                    </td>
                    <td className="p-4 text-slate-400 leading-relaxed">
                      {issue.issueSummary}
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-1 rounded-full bg-slate-900 text-[10px] font-bold uppercase tracking-tighter text-slate-500 border border-slate-700">
                        {issue.suggestedStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default ActivityDetails;
