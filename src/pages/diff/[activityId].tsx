import { useRouter } from "next/router";
import { useEffect, useState, FC, useCallback } from "react";
import axios from "axios";
import { debounce } from "lodash";
import DiffEditorLayout from "@/components/diff/DiffEditorLayout";
import { DocChangeData } from "@/components/diff/types";
import Head from "next/head";

const DiffEditorPage: FC = () => {
  const router = useRouter();
  const { activityId } = router.query;
  const [docChanges, setDocChanges] = useState<DocChangeData[]>([]);
  const [pullRequestUrl, setPullRequestUrl] = useState<string | null>(null);
  const [prExists, setPrExists] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Persist change to backend
  const persistChange = useCallback(
    debounce(
      async (
        id: string,
        finalContent: string,
        status: string,
        hasBeenReviewed?: boolean
      ) => {
        try {
          setIsSaving(true);
          setSaveError(null);
          await axios.patch(`/api/diff/doc-change/${id}`, {
            finalContent,
            status,
            hasBeenReviewed,
          });
        } catch (err: unknown) {
          const msg = "Failed to save";
          setSaveError(msg);
        } finally {
          setIsSaving(false);
        }
      },
      2000
    ),
    []
  );

  // Fetch activity data and doc changes
  useEffect(() => {
    if (!activityId) return;

    const fetchActivityData = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(`/api/diff/activity/${activityId}`);
        setDocChanges(response.data.docChanges);
        setPullRequestUrl(response.data.pullRequestUrl);

        if (response.data.pullRequestUrl) {
          const prCheck = await axios.get(
            `/api/diff/activity/${activityId}/check-pr`
          );
          setPrExists(prCheck.data.exists);
        }
      } catch (err) {
        const errorMessage = axios.isAxiosError(err)
          ? err.response?.data?.message
          : "Failed to load activity data";
        setError(errorMessage || "Failed to load activity data");
        console.error("Error fetching activity:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchActivityData();
  }, [activityId]);

  // Update a doc change
  const handleUpdateDocChange = (id: string, data: Partial<DocChangeData>) => {
    setDocChanges((prev) =>
      prev.map((doc) => {
        if (doc.id === id) {
          const updated = { ...doc, ...data };
          // If suggestedDoc was updated by the editor, treat it as the new finalDoc
          const contentToSave = updated.finalDoc || updated.suggestedDoc;
          const statusToSave = updated.status || "edited";
          persistChange(
            id,
            contentToSave,
            statusToSave,
            updated.hasBeenReviewed
          );
          return updated;
        }
        return doc;
      })
    );
  };

  // Create pull request
  const handleCreatePullRequest = async (docIds: string[]) => {
    try {
      const response = await axios.post(
        `/api/diff/activity/${activityId}/create-pr`,
        {
          docIds,
        }
      );

      return response.data;
    } catch (err) {
      const errorMessage = axios.isAxiosError(err)
        ? err.response?.data?.message
        : "Failed to create pull request";
      throw new Error(errorMessage || "Failed to create pull request");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-lg font-medium">
            Loading documentation changes...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold mb-4">Error</h1>
          <p className="text-red-400 mb-6">{error}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Diff Editor - FluentDocs</title>
      </Head>
      <DiffEditorLayout
        docChanges={docChanges}
        onUpdateDocChange={handleUpdateDocChange}
        onCreatePullRequest={handleCreatePullRequest}
        activityId={String(activityId)}
        isSaving={isSaving}
        saveError={saveError}
        pullRequestUrl={pullRequestUrl}
        prExists={prExists}
      />
    </>
  );
};

export default DiffEditorPage;
