import { FC } from "react";
import { Save, GitBranch, Trash2, Eye } from "lucide-react";
import { DocChangeData } from "./types";

interface DiffBottomActionsProps {
  onSaveAndContinue: () => void;
  onCreatePullRequest: () => void;
  onDiscardChanges: () => void;
  onPreview: () => void;
  isLoading?: boolean;
  readyCount: number;
  totalCount: number;
  docChanges: DocChangeData[];
}

const DiffBottomActions: FC<DiffBottomActionsProps> = ({
  onSaveAndContinue,
  onCreatePullRequest,
  onDiscardChanges,
  onPreview,
  isLoading = false,
  readyCount,
  totalCount,
  docChanges,
}) => {
  return (
    <div className="bg-slate-800 border-t border-slate-700 flex shrink-0">
      {/* Summary Footer - Hidden on mobile/tablet to save space */}
      <div className="block p-4 lg:border-r lg:w-80 border-slate-700 text-sm shrink-0 text-slate-400 space-y-1">
        <p>
          <span className="font-medium">{docChanges.length}</span> total files
        </p>
        <p>
          <span className="font-medium">
            {docChanges.filter((d) => d.status === "ready").length}
          </span>{" "}
          ready for PR
        </p>
      </div>

      {/* Right: Actions */}
      <div className="flex-1 justify-end p-4 flex items-center gap-2">
        <button
          onClick={onDiscardChanges}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-red-900 hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed text-red-100 hover:text-red-50 transition-colors"
          title="Discard all changes"
        >
          <Trash2 size={18} />
          <span className="hidden sm:block">Discard</span>
        </button>

        <button
          onClick={onSaveAndContinue}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors font-medium"
          title="Save current file and move to next"
        >
          <Save size={18} />
          <span className="hidden md:block">Save & Continue</span>
          <span className="hidden sm:block md:hidden">Save</span>
        </button>

        <button
          onClick={onCreatePullRequest}
          disabled={isLoading || readyCount === 0}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors font-medium"
          title={
            readyCount === 0
              ? "No files ready for PR"
              : "Create PR with all ready files"
          }
        >
          <GitBranch size={18} />
          {isLoading ? (
            <span className="hidden sm:block">Creating...</span>
          ) : (
            <>
              <span className="hidden sm:block">Create PR</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DiffBottomActions;
