// filepath: src/components/diff/UnifiedDiffEditor.tsx
import { forwardRef } from "react";
import TiptapEditor, { TiptapEditorRef } from "./TiptapEditor";
import { DocChangeData } from "./types";

interface UnifiedDiffEditorProps {
  docChange: DocChangeData;
  pullRequestUrl: string | null;
  onContentChange: (content: string) => void;
}

const UnifiedDiffEditor = forwardRef<TiptapEditorRef, UnifiedDiffEditorProps>(
  ({ docChange, onContentChange, pullRequestUrl }, ref) => {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Editors Container */}
        <div className="flex-1 overflow-hidden flex gap-4 p-4">
          {/* Suggested Documentation (Editable) with Diff Highlighting */}
          <div className="flex-1 flex flex-col min-w-0">
            <h3 className="text-sm font-semibold text-slate-300 mb-2 px-2">
              Suggested Documentation
            </h3>
            <div className="flex-1 overflow-hidden">
              <TiptapEditor
                ref={ref}
                key={docChange.id}
                content={docChange.finalDoc || docChange.suggestedDoc}
                originalContent={docChange.originalDoc}
                showDiff={
                  !docChange.hasBeenReviewed &&
                  docChange.status !== "reviewed" &&
                  !pullRequestUrl
                }
                onChange={onContentChange}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
);

UnifiedDiffEditor.displayName = "UnifiedDiffEditor";

export default UnifiedDiffEditor;
