import { useRouter } from "next/router";
import { useEffect, useState, FC } from "react";
import axios from "axios";
import DiffEditorLayout from "@/components/diff/DiffEditorLayout";
import { DocChangeData } from "@/components/diff/types";

const DiffEditorPage: FC = () => {
  const router = useRouter();
  const { activityId } = router.query;
  const [docChanges, setDocChanges] = useState<DocChangeData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch activity data and doc changes
  useEffect(() => {
    if (!activityId) return;

    const fetchActivityData = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(`/api/diff/activity/${activityId}`);
        console.log(response.data);
        setDocChanges(response.data);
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
    console.log(data);
    setDocChanges((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, ...data } : doc))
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
    <DiffEditorLayout
      docChanges={docChanges}
      onUpdateDocChange={handleUpdateDocChange}
      onCreatePullRequest={handleCreatePullRequest}
      activityId={String(activityId)}
    />
  );
};

export default DiffEditorPage;
