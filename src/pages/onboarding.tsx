import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Button from "../components/Button";
import Head from "next/head";
import { Github } from "lucide-react";
import { useSession } from "next-auth/react";
import CustomSelect from "../components/CustomSelect";
import axios from "axios";

interface Repository {
  id: number;
  name: string;
}

export default function Onboarding() {
  const router = useRouter();
  const { data: session } = useSession();
  const { installation_id } = router.query;
  const [workspaceName, setWorkspaceName] = useState("My Project Docs");
  const [repo, setRepo] = useState("");
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [docsPathInput, setDocsPathInput] = useState("");
  const [detectedDocFiles, setDetectedDocFiles] = useState<string[]>([]);
  const [automationMode, setAutomationMode] = useState("suggest");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper to check if all required fields are filled
  const isFormValid =
    workspaceName.trim() !== "" &&
    repo.trim() !== "" &&
    docsPathInput.trim() !== "" &&
    automationMode.trim() !== "" &&
    agreed;

  useEffect(() => {
    // Prevent access if user already has a workspace
    if (session?.user) {
      axios
        .get("/api/workspace/check")
        .then((res) => {
          if (res.data.hasWorkspace) {
            router.replace("/dashboard");
          }
        })
        .catch(() => {});
    }
  }, [session, router]);

  useEffect(() => {
    if (installation_id) {
      setIsLoading(true);
      axios
        .get(`/api/github/repositories?installation_id=${installation_id}`)
        .then((res) => {
          setRepositories(res.data);
          if (res.data.length > 0) {
            setRepo(res.data[0].name); // Auto-select the first repository
          }
          setIsLoading(false);
        })
        .catch((error) => {
          // console.error("Failed to fetch repositories:", error);
          setIsLoading(false);
        });
    }
  }, [installation_id]);

  useEffect(() => {
    if (repo && installation_id) {
      axios
        .get(
          `/api/github/repository-files?installation_id=${installation_id}&repo_name=${repo}`
        )
        .then((res) => {
          setDetectedDocFiles(res.data.detectedFiles || []);
          // Pre-fill docsPathInput if not already set
          if (
            !docsPathInput &&
            res.data.detectedFiles &&
            res.data.detectedFiles.length > 0
          ) {
            setDocsPathInput(res.data.detectedFiles.join(", ") + ", ");
          }
        })
        .catch((error) => {
          console.error("Failed to fetch detected files:", error);
        });
    }
  }, [repo, installation_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const response = await axios.post("/api/onboarding", {
        workspaceName,
        githubRepoId: repo,
        docsPath: docsPathInput,
        automationMode,
        installationId: installation_id,
      });
      setIsLoading(false);
      router.push("/dashboard");
    } catch (err: any) {
      setIsLoading(false);
      setError(err.response?.data?.message || "Failed to save onboarding data");
      console.error("Failed to save onboarding data", err.response?.data);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Head>
        <title>Onboarding - FluentDocs</title>
      </Head>
      <div className="container mx-auto px-4 py-16 max-w-2xl">
        <h1 className="text-4xl font-bold text-white mb-4">
          Setup Your Repository
        </h1>
        <p className="text-slate-400 mb-8">
          Just a few steps to get started with FluentDocs.
        </p>

        {error && (
          <div className="bg-red-900/20 border border-red-500/30 text-red-400 p-4 rounded-md mb-8">
            <p className="font-semibold">An error occurred:</p>
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* <div className="space-y-2">
            <label
              htmlFor="workspaceName"
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              1. Workspace Name
            </label>
            <input
              type="text"
              id="workspaceName"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="e.g., My Project Docs"
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p className="text-xs text-slate-500 mt-2">
              Give your documentation project a name.
            </p>
          </div> */}

          <div className="space-y-2">
            <label
              htmlFor="repo"
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              1. Select Repository
            </label>
            <CustomSelect
              value={repo}
              onChange={(value) => setRepo(value)}
              options={repositories.map((r) => ({
                value: r.name,
                label: r.name,
              }))}
              placeholder="Select a repository"
              isLoading={isLoading}
              disabled={isLoading}
            />
            <p className="text-xs text-slate-500 mt-2">
              MVP supports linking one repository only. Future versions will
              allow multiple.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="docsPath"
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              2. Documentation Source
            </label>
            <input
              type="text"
              id="docsPath"
              value={docsPathInput}
              onChange={(e) => setDocsPathInput(e.target.value)}
              placeholder="e.g., /docs, README.md, docs/api.md"
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p className="text-xs text-slate-500 mt-2">
              Enter one or more documentation paths, separated by commas.
            </p>
          </div>

          <div className="space-y-3">
            <span className="block text-sm font-medium text-slate-300">
              3. Automation Mode
            </span>
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-4 rounded-md border border-slate-700 cursor-pointer hover:border-slate-600 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-900/20 transition-all">
                <input
                  type="radio"
                  name="automationMode"
                  value="suggest"
                  checked={automationMode === "suggest"}
                  onChange={() => setAutomationMode("suggest")}
                  className="form-radio h-4 w-4 text-blue-600 bg-slate-800 border-slate-600 focus:ring-blue-500 mt-0.5"
                />
                <div>
                  <span className="font-semibold text-white">Suggest Only</span>
                  <p className="text-sm text-slate-400">
                    The agent detects outdated docs and creates pull requests
                    with AI-generated suggestions for you to review.
                  </p>
                </div>
              </label>
              <label className="flex items-start gap-3 p-4 rounded-md border border-slate-700 cursor-pointer hover:border-slate-600 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-900/20 transition-all">
                <input
                  type="radio"
                  name="automationMode"
                  value="passive"
                  checked={automationMode === "passive"}
                  onChange={() => setAutomationMode("passive")}
                  className="form-radio h-4 w-4 text-blue-600 bg-slate-800 border-slate-600 focus:ring-blue-500 mt-0.5"
                />
                <div>
                  <span className="font-semibold text-white">Passive</span>
                  <p className="text-sm text-slate-400">
                    The agent only detects outdated docs and notifies you,
                    without generating suggestions.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={() => setAgreed(!agreed)}
                className="form-checkbox h-4 w-4 text-blue-600 bg-slate-800 border-slate-600 rounded focus:ring-blue-500"
                required
              />
              <span className="text-sm text-slate-400">
                I understand this repository will be monitored for doc updates
                by our AI Agent.
              </span>
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full cursor-pointer sm:w-auto disabled:bg-slate-600"
            disabled={!isFormValid || isLoading}
          >
            <Github className="w-4 h-4 mr-2" />
            {isLoading ? "Setting up..." : "Complete Setup"}
          </Button>
        </form>
      </div>
    </div>
  );
}
