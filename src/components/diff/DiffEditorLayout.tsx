// filepath: src/components/diff/DiffEditorLayout.tsx
import { FC, useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/router";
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
}

const DiffEditorLayout: FC<DiffEditorLayoutProps> = ({
  docChanges,
  onUpdateDocChange,
  onCreatePullRequest,
  activityId,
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

      console.log(getInitialDocId());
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

  // Update currentDocId when URL changes (e.g., on page load)
  // useEffect(() => {
  //   const docIdFromUrl = router.query.docId as string;
  //   if (docIdFromUrl && docChanges.some((doc) => doc.id === docIdFromUrl)) {
  //     setCurrentDocId(docIdFromUrl);
  //   }
  // }, [router.query.docId, docChanges]);

  const [previewContent, setPreviewContent] = useState<{
    fileName: string;
    content: string;
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    type: "discard" | "reject-all" | "accept-all" | "create-pr";
  }>({ show: false, type: "accept-all" });
  const [isLoading, setIsLoading] = useState(false);

  const currentDoc = docChanges.find((doc) => doc.id === currentDocId);

  const readyCount = docChanges.filter((doc) => doc.status === "ready").length;

  // Handle content change
  const handleContentChange = useCallback(
    (content: string) => {
      if (currentDoc) {
        onUpdateDocChange(currentDoc.id, {
          finalDoc: content,
          status:
            currentDoc.status === "pending" ? "edited" : currentDoc.status,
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
  const handleSaveAndContinue = useCallback(() => {
    if (currentDoc) {
      // Save all changes in the editor (accept all inserts, discard all deletes)
      editorRef.current?.saveAllChanges();

      // Mark as ready if it has changes
      const status =
        currentDoc.finalDoc && currentDoc.finalDoc !== currentDoc.originalDoc
          ? "ready"
          : "reviewed";
      onUpdateDocChange(currentDoc.id, { status });

      // Move to next pending/edited document
      const currentIndex = docChanges.findIndex(
        (doc) => doc.id === currentDoc.id
      );
      const nextDoc = docChanges
        .slice(currentIndex + 1)
        .find((doc) => doc.status !== "applied");

      if (nextDoc) {
        setCurrentDocId(nextDoc.id);
      } else {
        alert("All files processed!");
      }
    }
  }, [currentDoc, docChanges, onUpdateDocChange]);

  // Discard changes
  const handleDiscardChanges = useCallback(() => {
    setConfirmDialog({ show: true, type: "discard" });
  }, []);

  const confirmDiscard = useCallback(() => {
    if (currentDoc) {
      console.log("hering");
      // Discard all deleted text widgets in the editor
      editorRef.current?.discardAllDeletes();

      onUpdateDocChange(currentDoc.id, {
        finalDoc: undefined,
        status: "pending",
      });
      setConfirmDialog({ show: false, type: "discard" });
    }
  }, [currentDoc, onUpdateDocChange]);

  // Preview
  const handlePreview = useCallback(() => {
    if (currentDoc) {
      setPreviewContent({
        fileName: currentDoc.docPath,
        content: currentDoc.finalDoc || currentDoc.suggestedDoc,
      });
    }
  }, [currentDoc]);

  // Create pull request
  const handleCreatePullRequest = useCallback(async () => {
    const readyDocs = docChanges.filter((doc) => doc.status === "ready");
    if (readyDocs.length === 0) {
      alert(
        "No files are ready for PR. Please review and mark files as ready."
      );
      return;
    }

    setConfirmDialog({ show: true, type: "create-pr" });
  }, [docChanges]);

  const confirmCreatePR = useCallback(async () => {
    setConfirmDialog({ show: false, type: "create-pr" });
    setIsLoading(true);
    try {
      const readyDocs = docChanges.filter((doc) => doc.status === "ready");
      await onCreatePullRequest(readyDocs.map((doc) => doc.id));

      // Update status to applied
      readyDocs.forEach((doc) => {
        onUpdateDocChange(doc.id, { status: "applied" });
      });

      alert("Pull request created successfully!");
    } catch (error) {
      console.error("Error creating PR:", error);
      alert("Failed to create pull request. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [docChanges, onUpdateDocChange, onCreatePullRequest]);

  const getConfirmMessage = () => {
    switch (confirmDialog.type) {
      case "discard":
        return "Are you sure you want to discard changes to this file? This action cannot be undone.";
      case "reject-all":
        return "Are you sure you want to reject all AI suggestions for this file?";
      case "accept-all":
        return "Are you sure you want to accept all AI suggestions for this file?";
      case "create-pr":
        const readyCount = docChanges.filter(
          (doc) => doc.status === "ready"
        ).length;
        return `This will create a pull request with ${readyCount} file${
          readyCount !== 1 ? "s" : ""
        }. Continue?`;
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
          <DiffTopToolbar
            docChange={currentDoc}
            onCopyContent={handleCopyContent}
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            isSidebarOpen={isSidebarOpen}
          />
          <UnifiedDiffEditor
            ref={editorRef}
            docChange={currentDoc}
            onContentChange={handleContentChange}
          />
        </div>
      </div>
      {/* Bottom Actions */}
      <DiffBottomActions
        docChanges={docChanges}
        onSaveAndContinue={handleSaveAndContinue}
        onCreatePullRequest={handleCreatePullRequest}
        onDiscardChanges={handleDiscardChanges}
        onPreview={handlePreview}
        isLoading={isLoading}
        readyCount={readyCount}
        totalCount={docChanges.length}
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
              ? "Create Pull Request?"
              : "Confirm Action?"
          }
          message={getConfirmMessage()}
          confirmText={
            confirmDialog.type === "discard"
              ? "Discard"
              : confirmDialog.type === "create-pr"
              ? "Create PR"
              : "Confirm"
          }
          isDangerous={confirmDialog.type === "discard"}
          onConfirm={
            confirmDialog.type === "discard"
              ? confirmDiscard
              : confirmDialog.type === "create-pr"
              ? confirmCreatePR
              : () => setConfirmDialog({ show: false, type: "accept-all" })
          }
          onCancel={() => setConfirmDialog({ show: false, type: "accept-all" })}
        />
      )}
    </div>
  );
};

export default DiffEditorLayout;
