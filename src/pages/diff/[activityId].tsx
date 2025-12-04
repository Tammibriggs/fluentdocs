import { useRouter } from "next/router";
import { FC } from "react";

// This is a placeholder for the diff editor page.
// In a real application, you would fetch activity data based on the ID
// and render a proper diff editor for the user to review and approve changes.

const DiffEditorPage: FC = () => {
  const router = useRouter();
  const { activityId } = router.query;

  return (
    <div className="min-h-screen bg-slate-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Diff Editor</h1>
        <p className="text-slate-400 mb-8">
          Showing suggested changes for Activity ID:{" "}
          <span className="font-mono text-blue-400">{activityId}</span>
        </p>

        <div className="bg-slate-800 rounded-lg p-6">
          <h2 className="text-xl font-semibold mb-4">
            Suggested Changes for <span className="font-mono">docs/api.md</span>
          </h2>
          <pre className="bg-slate-900 p-4 rounded-md text-sm overflow-x-auto">
            <code>
              <span className="text-red-400">
                - function oldApiMethod() &#123;...&#125;
              </span>
              <br />
              <span className="text-green-400">
                + function newApiMethod() &#123;...&#125;
              </span>
            </code>
          </pre>
          <div className="mt-6 flex justify-end gap-4">
            <button className="px-4 py-2 rounded-md bg-slate-700 hover:bg-slate-600 transition-colors">
              Edit Suggestion
            </button>
            <button className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 transition-colors">
              Apply & Create Pull Request
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiffEditorPage;
