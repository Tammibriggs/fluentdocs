import { FC } from "react";
import { Save, GitBranch, Trash2, Eye } from "lucide-react";
import { DocChangeData } from "./types";

interface DiffBottomActionsProps {
  onSaveAndContinue: () => void;
  onCreatePullRequest: () => void;
  onDiscardChanges: () => void;
  onRestoreSuggested: () => void;
  onPreview: () => void;
  isLoading?: boolean;
  readyCount: number;
  totalCount: number;
  docChanges: DocChangeData[];
  isDiscardDisabled?: boolean;
  isRestoreDisabled?: boolean;
  isSaveDisabled?: boolean;
  pullRequestUrl?: string | null;
  prExists?: boolean;
}

const DiffBottomActions: FC<DiffBottomActionsProps> = ({
  onSaveAndContinue,
  onCreatePullRequest,
  onDiscardChanges,
  onRestoreSuggested,
  onPreview,
  isLoading = false,
  readyCount,
  totalCount,
  docChanges,
  isDiscardDisabled = false,
  isRestoreDisabled = false,
  isSaveDisabled = false,
  pullRequestUrl = null,
  prExists = false,
}) => {
  const allReviewed = readyCount === totalCount && totalCount > 0;
  const isUpdate = !!pullRequestUrl && prExists;

  return (
    <div className="bg-slate-800 border-t border-slate-700 flex shrink-0">
      {/* Summary Footer - Hidden on mobile/tablet to save space */}
      <div className="block p-4 lg:border-r lg:w-80 border-slate-700 text-sm shrink-0 text-slate-400 space-y-1">
        <p>
          <span className="font-medium">{docChanges.length}</span> total files
        </p>
        <p>
          <span className="font-medium">
            {docChanges.filter((d) => d.status === "reviewed").length}
          </span>{" "}
          reviewed
        </p>
      </div>

      {/* Right: Actions */}
      <div className="flex-1 justify-end p-4 flex items-center gap-2">
        <button
          onClick={onDiscardChanges}
          disabled={isLoading || isDiscardDisabled}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-red-900 hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed text-red-100 hover:text-red-50 transition-colors"
          title="Discard all changes and revert to original"
        >
          <Trash2 size={18} />
          <span className="hidden sm:block">Discard</span>
        </button>

        <button
          onClick={onRestoreSuggested}
          disabled={isLoading || isRestoreDisabled}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-100 transition-colors"
          title="Restore the AI suggested content"
        >
          <Eye size={18} />
          <span className="hidden sm:block">Restore Suggested</span>
        </button>

        <button
          onClick={onSaveAndContinue}
          disabled={isLoading || isSaveDisabled}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors font-medium"
          title="Accept all suggestions for this file and move to next"
        >
          <Save size={18} />
          <span className="hidden md:block">Accept & Continue</span>
          <span className="hidden sm:block md:hidden">Accept </span>
        </button>

        <button
          onClick={onCreatePullRequest}
          disabled={isLoading || !allReviewed}
          className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors font-medium"
          title={
            !allReviewed
              ? `Review all files to create PR (${readyCount}/${totalCount})`
              : isUpdate
              ? "Update existing Pull Request"
              : "Create PR with all reviewed files"
          }
        >
          <GitBranch size={18} />
          {isLoading ? (
            <span className="hidden sm:block">
              {isUpdate ? "Updating..." : "Creating..."}
            </span>
          ) : (
            <>
              <span className="hidden sm:block">
                {isUpdate ? "Update PR" : "Create PR"}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DiffBottomActions;
