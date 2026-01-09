import { FC, useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import FileNavigationPanel from "./FileNavigationPanel";
import DiffTopToolbar from "./DiffTopToolbar";
import UnifiedDiffEditor from "./UnifiedDiffEditor";
import DiffBottomActions from "./DiffBottomActions";
import PreviewModal from "./PreviewModal";
import ConfirmDialog from "./ConfirmDialog";
import { DocChangeData } from "./types";
import { TiptapEditorRef } from "./TiptapEditor";

interface DiffEditorLayoutProps {
  docChanges: DocChangeData[];
  onUpdateDocChange: (id: string, data: Partial<DocChangeData>) => void;
  onCreatePullRequest: (docIds: string[]) => Promise<void>;
  activityId: string; // Available in props but not currently used
  isSaving?: boolean;
  saveError?: string | null;
  pullRequestUrl?: string | null;
  prExists?: boolean;
}

const DiffEditorLayout: FC<DiffEditorLayoutProps> = ({
  docChanges,
  onUpdateDocChange,
  onCreatePullRequest,
  activityId,
  isSaving = false,
  saveError = null,
  pullRequestUrl = null,
  prExists = false,
}) => {
  const router = useRouter();
  const editorRef = useRef<TiptapEditorRef>(null);

  const [currentDocId, setCurrentDocId] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    if (router.isReady) {
      // Get initial docId from URL query or default to first doc
      const getInitialDocId = () => {
        const docIdFromUrl = router.query.docId as string;

        if (docIdFromUrl && docChanges.some((doc) => doc.id === docIdFromUrl)) {
          return docIdFromUrl;
        }
        return docChanges[0]?.id || "";
      };

      setCurrentDocId(getInitialDocId());
    }
  }, [router.query]);

  // Sync currentDocId with URL when it changes
  useEffect(() => {
    if (currentDocId) {
      const currentQuery = { ...router.query };
      if (currentQuery.docId !== currentDocId) {
        router.replace(
          {
            pathname: router.pathname,
            query: { ...currentQuery, docId: currentDocId },
          },
          undefined,
          { shallow: true }
        );
      }
    }
  }, [currentDocId, activityId, router]);

  const [previewContent, setPreviewContent] = useState<{
    fileName: string;
    content: string;
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    type: "discard" | "reject-all" | "accept-all" | "create-pr" | "restore";
  }>({ show: false, type: "accept-all" });
  const [isLoading, setIsLoading] = useState(false);

  const currentDoc = docChanges.find((doc) => doc.id === currentDocId);

  const reviewedCount = docChanges.filter(
    (doc) => doc.status === "reviewed"
  ).length;

  const isDiscardDisabled = currentDoc?.finalDoc === currentDoc?.originalDoc;
  const isRestoreDisabled = currentDoc?.finalDoc === currentDoc?.suggestedDoc;
  const isSaveDisabled = currentDoc?.status === "reviewed";

  // Handle content change
  const handleContentChange = useCallback(
    (content: string) => {
      if (currentDoc) {
        onUpdateDocChange(currentDoc.id, {
          finalDoc: content,
          status: "edited",
        });
      }
    },
    [currentDoc, onUpdateDocChange]
  );

  // Copy AI suggestion
  const handleCopyContent = useCallback(() => {
    if (currentDoc) {
      navigator.clipboard.writeText(currentDoc.suggestedDoc);
    }
  }, [currentDoc]);

  // Save and continue to next doc
  const handleSaveAndContinue = () => {
    setConfirmDialog({ show: true, type: "accept-all" });
  };

  const confirmSaveAndContinue = useCallback(() => {
    if (currentDoc) {
      // First, clear all decorations in the editor
      if (editorRef.current) {
        editorRef.current.saveAllChanges();
      }

      onUpdateDocChange(currentDoc.id, {
        status: "reviewed",
        hasBeenReviewed: true,
        finalDoc: currentDoc.finalDoc || currentDoc.suggestedDoc,
      });

      // Move to next doc if available
      const currentIndex = docChanges.findIndex((d) => d.id === currentDocId);
      if (currentIndex < docChanges.length - 1) {
        setCurrentDocId(docChanges[currentIndex + 1].id);
      }
      setConfirmDialog({ show: false, type: "accept-all" });
    }
  }, [currentDoc, docChanges, currentDocId, onUpdateDocChange]);

  // Discard changes
  const handleDiscardChanges = () => {
    setConfirmDialog({ show: true, type: "discard" });
  };

  const confirmDiscard = useCallback(() => {
    if (currentDoc) {
      // Use the ref to reset the editor content directly
      if (editorRef.current) {
        editorRef.current.resetContent(currentDoc.originalDoc);
      }

      onUpdateDocChange(currentDoc.id, {
        finalDoc: currentDoc.originalDoc,
        status: "edited",
      });
      setConfirmDialog({ show: false, type: "discard" });
    }
  }, [currentDoc, onUpdateDocChange]);

  // Restore suggested content
  const handleRestoreSuggested = () => {
    setConfirmDialog({ show: true, type: "restore" });
  };

  const confirmRestoreSuggested = useCallback(() => {
    if (currentDoc && editorRef.current) {
      editorRef.current.resetContent(currentDoc.suggestedDoc);
      onUpdateDocChange(currentDoc.id, {
        finalDoc: currentDoc.suggestedDoc,
        status: "edited",
        hasBeenReviewed: false,
      });
      setConfirmDialog({ show: false, type: "accept-all" });
    }
  }, [currentDoc, onUpdateDocChange]);

  // Preview
  const handlePreview = () => {
    setPreviewContent({
      fileName: currentDoc?.docPath || "",
      content: currentDoc?.finalDoc || currentDoc?.suggestedDoc || "",
    });
  };

  // Create pull request
  const handleCreatePullRequest = () => {
    setConfirmDialog({ show: true, type: "create-pr" });
  };

  const confirmCreatePR = useCallback(async () => {
    setConfirmDialog({ show: false, type: "create-pr" });
    setIsLoading(true);
    try {
      const reviewedDocs = docChanges.filter(
        (doc) => doc.status === "reviewed"
      );
      const result = (await onCreatePullRequest(
        reviewedDocs.map((doc) => doc.id)
      )) as any;

      // Update status to reviewed (since applied is no longer a status)
      reviewedDocs.forEach((doc) => {
        onUpdateDocChange(doc.id, { status: "reviewed" });
      });

      const prUrl = result?.prUrl || pullRequestUrl;

      toast.success(
        <div className="flex flex-col gap-1">
          <span>
            {prExists
              ? "Pull request updated successfully!"
              : "Pull request created successfully!"}
          </span>
          {prUrl && (
            <a
              href={prUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline font-medium hover:text-blue-100 transition-colors flex items-center gap-1"
            >
              View on GitHub
            </a>
          )}
        </div>,
        {
          autoClose: 5000,
        }
      );
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        "Failed to create pull request. Please try again.";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [
    docChanges,
    onUpdateDocChange,
    onCreatePullRequest,
    prExists,
    pullRequestUrl,
  ]);

  const getConfirmMessage = () => {
    switch (confirmDialog.type) {
      case "discard":
        return "This will revert all changes and restore the file to its original state. All manual edits and AI suggestions will be lost. Continue?";
      case "reject-all":
        return "Are you sure you want to reject all AI suggestions for this file?";
      case "accept-all":
        return "This will accept all remaining suggested changes and mark this file as reviewed. You will then be moved to the next file. Continue?";
      case "restore":
        return "This will overwrite your current edits with the original AI suggestion. Continue?";
      case "create-pr":
        return pullRequestUrl && prExists
          ? "This will update the existing pull request with all reviewed changes. Continue?"
          : "This will create a pull request with all reviewed changes. Continue?";
      default:
        return "";
    }
  };

  if (!currentDoc) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium">No documentation files found</p>
          <p className="text-slate-400">
            Please add documentation files to review
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-slate-900 text-white flex flex-col overflow-hidden">
      {/* Header with Logo and Back Button */}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Overlay for mobile when sidebar is open */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Left Navigation Panel */}
        <FileNavigationPanel
          docChanges={docChanges}
          currentDocId={currentDocId}
          onSelectDoc={(id) => {
            setCurrentDocId(id);
            // On mobile, close sidebar after selection
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setIsSidebarOpen(false);
            }
          }}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Right: Diff Editor */}
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Top Toolbar */}
          {currentDoc && (
            <DiffTopToolbar
              docChange={currentDoc}
              onCopyContent={handleCopyContent}
              onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
              isSidebarOpen={isSidebarOpen}
              isSaving={isSaving}
              saveError={saveError}
            />
          )}
          {currentDoc && (
            <UnifiedDiffEditor
              ref={editorRef}
              docChange={currentDoc}
              pullRequestUrl={pullRequestUrl}
              onContentChange={handleContentChange}
            />
          )}
        </div>
      </div>
      {/* Bottom Actions */}
      <DiffBottomActions
        docChanges={docChanges}
        onSaveAndContinue={handleSaveAndContinue}
        onCreatePullRequest={handleCreatePullRequest}
        onDiscardChanges={handleDiscardChanges}
        onRestoreSuggested={handleRestoreSuggested}
        onPreview={handlePreview}
        isLoading={isLoading}
        readyCount={reviewedCount}
        totalCount={docChanges.length}
        isDiscardDisabled={isDiscardDisabled}
        isRestoreDisabled={isRestoreDisabled}
        isSaveDisabled={isSaveDisabled}
        pullRequestUrl={pullRequestUrl}
        prExists={prExists}
      />

      {/* Preview Modal */}
      {previewContent && (
        <PreviewModal
          content={previewContent.content}
          fileName={previewContent.fileName}
          onClose={() => setPreviewContent(null)}
        />
      )}

      {/* Confirm Dialog */}
      {confirmDialog.show && (
        <ConfirmDialog
          title={
            confirmDialog.type === "discard"
              ? "Discard Changes?"
              : confirmDialog.type === "create-pr"
              ? pullRequestUrl && prExists
                ? "Update Pull Request?"
                : "Create Pull Request?"
              : confirmDialog.type === "accept-all"
              ? "Accept & Continue?"
              : confirmDialog.type === "restore"
              ? "Restore Suggestion?"
              : "Confirm Action?"
          }
          message={getConfirmMessage()}
          confirmText={
            confirmDialog.type === "discard"
              ? "Discard"
              : confirmDialog.type === "create-pr"
              ? pullRequestUrl && prExists
                ? "Update PR"
                : "Create PR"
              : confirmDialog.type === "accept-all"
              ? "Accept"
              : confirmDialog.type === "restore"
              ? "Restore"
              : "Confirm"
          }
          isDangerous={
            confirmDialog.type === "discard" || confirmDialog.type === "restore"
          }
          onConfirm={
            confirmDialog.type === "discard"
              ? confirmDiscard
              : confirmDialog.type === "create-pr"
              ? confirmCreatePR
              : confirmDialog.type === "accept-all"
              ? confirmSaveAndContinue
              : confirmDialog.type === "restore"
              ? confirmRestoreSuggested
              : () => setConfirmDialog({ show: false, type: "accept-all" })
          }
          onCancel={() => setConfirmDialog({ show: false, type: "accept-all" })}
        />
      )}
    </div>
  );
};

export default DiffEditorLayout;
