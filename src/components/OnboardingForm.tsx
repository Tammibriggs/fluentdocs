import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import Link from "next/link";
import CustomSelect from "@/components/CustomSelect";
import Button from "@/components/Button";
import { Github } from "lucide-react";
import { toast } from "react-toastify";

interface Repository {
  id: number;
  name: string;
  message?: string;
}

interface Installation {
  id: number;
  account: {
    login: string;
    avatar_url: string;
  };
}

interface OnboardingFormProps {
  onSuccess: () => void;
  initialData?: {
    workspaceId: string;
    repoName: string;
    githubOwner: string;
    docsPath: string[];
    automationMode: string;
    installationId: string;
  };
}

function hasParentPathConflict(paths: string[]): string[] {
  // Normalize and remove leading/trailing slashes
  const normalized = paths.map((p) => p.replace(/^\/+|\/+$/g, ""));
  const conflicts: string[] = [];
  for (let i = 0; i < normalized.length; i++) {
    for (let j = 0; j < normalized.length; j++) {
      if (i !== j && normalized[j].startsWith(normalized[i] + "/")) {
        conflicts.push(paths[j]);
      }
    }
  }
  return Array.from(new Set(conflicts));
}

function OnboardingForm({ onSuccess, initialData }: OnboardingFormProps) {
  const router = useRouter();
  const { installation_id } = router.query;
  const [repo, setRepo] = useState(""); // owner/repoName
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [docsPathInput, setDocsPathInput] = useState("");
  const [automationMode, setAutomationMode] = useState("suggest-only");
  const [agreed, setAgreed] = useState(!!initialData);
  const [error, setError] = useState<string | null>(null);

  const [installations, setInstallations] = useState<Installation[]>([]);
  const [selectedInstallationId, setSelectedInstallationId] = useState<
    string | null
  >(null);
  const [isLoadingInstallations, setIsLoadingInstallations] = useState(true);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [isLoadingDocsPath, setIsLoadingDocsPath] = useState(false);
  const [repoChanged, setRepoChanged] = useState(false);

  // Track if form values have changed from initialData
  const [hasChanges, setHasChanges] = useState(false);

  const isFormValid =
    repo.trim() !== "" &&
    docsPathInput.trim() !== "" &&
    automationMode.trim() !== "" &&
    agreed;

  useEffect(() => {
    setIsLoadingInstallations(true);
    axios
      .get("/api/github/installations")
      .then((res) => {
        const fetchedInstallations = res.data;
        setInstallations(fetchedInstallations);
        if (fetchedInstallations.length > 0) {
          const urlInstallationId = String(installation_id);
          const preselected = fetchedInstallations.find(
            (inst: Installation) => String(inst.id) === urlInstallationId
          );

          if (preselected) {
            setSelectedInstallationId(String(preselected.id));
          } else {
            setSelectedInstallationId(String(fetchedInstallations[0].id));
          }
        }
        setIsLoadingInstallations(false);
      })
      .catch((err) => {
        console.error("Failed to fetch installations", err);
        setIsLoadingInstallations(false);
      });
  }, [installation_id]);

  useEffect(() => {
    if (selectedInstallationId) {
      setIsLoadingRepos(true);
      // setRepositories([]);
      axios
        .get(
          `/api/github/repositories?installation_id=${selectedInstallationId}`
        )
        .then((res) => {
          setRepositories(res.data);
          if (res.data.length > 0 && !initialData) {
            // Don't auto-select a repo to encourage searching
          } else if (
            initialData &&
            initialData.installationId === selectedInstallationId
          ) {
            setRepo(`${initialData?.githubOwner}/${initialData?.repoName}`);
          }
          setIsLoadingRepos(false);
        })
        .catch((error) => {
          console.error("Failed to fetch repositories:", error);
          setIsLoadingRepos(false);
        });
    }
  }, [selectedInstallationId, initialData]);

  useEffect(() => {
    if (
      initialData &&
      String(initialData.installationId) === String(selectedInstallationId) &&
      repositories.length
    ) {
      setRepo(`${initialData.githubOwner}/${initialData.repoName}`);
      setDocsPathInput(initialData.docsPath?.join(", ") || "");
      setAutomationMode(initialData.automationMode || "pull-request");
      setAgreed(true);
    }
  }, [selectedInstallationId, initialData, repositories]);

  useEffect(() => {
    if (
      initialData &&
      repo &&
      `${initialData.githubOwner}/${initialData.repoName}` !== repo
    ) {
      setRepoChanged(true);
    } else {
      setRepoChanged(false);
    }
  }, [repo, initialData]);

  useEffect(() => {
    if (!initialData) {
      setHasChanges(true); // Always allow submit for onboarding
      return;
    }
    const repoValue = `${initialData.githubOwner}/${initialData.repoName}`;
    const docsPathValue = initialData.docsPath?.join(", ") || "";
    // Remove trailing comma for comparison
    const docsPathInputNormalized = docsPathInput.trim().replace(/,+$/, "");
    const docsPathValueNormalized = docsPathValue.trim().replace(/,+$/, "");
    const changed =
      repo !== repoValue ||
      docsPathInputNormalized !== docsPathValueNormalized ||
      automationMode !== initialData.automationMode;
    setHasChanges(changed);
  }, [repo, docsPathInput, automationMode, initialData]);

  const searchRepositories = async (searchTerm: string) => {
    if (!selectedInstallationId) return [];
    const selectedInstallation = installations.find(
      (inst) => String(inst.id) === selectedInstallationId
    );
    const owner = selectedInstallation?.account.login;
    if (!owner) return [];
    try {
      const res = await axios.get(
        `/api/github/search-repositories?installation_id=${selectedInstallationId}&q=${searchTerm}&owner=${owner}`
      );
      return res.data.map((repo: any) => ({
        value: repo.name,
        label: repo.name,
        message: repo.message,
        id: repo.id,
        ownerId: repo.ownerId,
      }));
    } catch (error) {
      console.error("Failed to search repositories:", error);
      return [];
    }
  };

  useEffect(() => {
    if (
      selectedInstallationId &&
      router.query.installation_id !== selectedInstallationId
    ) {
      router.replace(
        {
          pathname: router.pathname,
          query: { ...router.query, installation_id: selectedInstallationId },
        },
        undefined,
        { shallow: true }
      );
    }
  }, [selectedInstallationId, router.pathname, router.query, router]);

  useEffect(() => {
    if (repo && selectedInstallationId) {
      setIsLoadingDocsPath(true);
      axios
        .get(
          `/api/github/repository-files?installation_id=${selectedInstallationId}&repo_name=${repo}`
        )
        .then((res) => {
          if (res.data.detectedFiles && res.data.detectedFiles.length > 0) {
            if (initialData?.repoName === repo.split("/")[1]) {
              setDocsPathInput(initialData.docsPath?.join(", ") || "");
            } else {
              setDocsPathInput(res.data.detectedFiles.join(", ") + ", ");
            }
          }
          setIsLoadingDocsPath(false);
        })
        .catch((error) => {
          console.error("Failed to fetch detected files:", error);
          setIsLoadingDocsPath(false);
        });
    }
  }, [repo, selectedInstallationId, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // setError(null);
    setIsLoading(true);
    // Validate docsPathInput for parent/subpath conflicts
    const docsPathArray = docsPathInput
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const conflictPaths = hasParentPathConflict(docsPathArray);
    if (conflictPaths.length > 0) {
      setIsLoading(false);
      toast.error(
        `You have added both a parent folder and its subfolder/file: ${conflictPaths.join(
          ", "
        )}. Please only add the parent folder or its subpaths, not both.`
      );
      return;
    }
    try {
      if (initialData) {
        // Editing existing repository, call manage-repository endpoint
        await axios.put("/api/workspace/manage-repository", {
          workspaceId: initialData.workspaceId, // You may need to pass the correct workspaceId here
          githubRepoName: repo.split("/")[1],
          docsPath: docsPathInput.trim().replace(/,+$/, ""),
          automationMode,
          installationId: selectedInstallationId,
        });
      } else {
        // Onboarding new repository
        await axios.post("/api/onboarding", {
          githubRepoName: repo.split("/")[1],
          docsPath: docsPathInput.trim().replace(/,+$/, ""),
          automationMode,
          installationId: selectedInstallationId,
        });
      }
      setIsLoading(false);
      toast.success(
        initialData
          ? "Settings updated successfully"
          : "Repository setup complete"
      );
      onSuccess();
    } catch (err: any) {
      setIsLoading(false);
      const message = err.response?.data?.message || "Failed to save settings";
      // setError(message);
      toast.error(message);
      console.error("Failed to save settings", err.response?.data);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-4">
        {initialData ? "Manage Repository" : "Setup Your Repository"}
      </h1>
      <p className="text-slate-400 mb-8">
        {initialData
          ? "Update your repository settings below."
          : "First, let's get your repository setup. Select your GitHub account and the repository you want to connect."}
      </p>

      {/* {error && (
        <div className="bg-red-900/20 border border-red-500/30 text-red-400 p-4 rounded-md mb-8">
          <p className="font-semibold">An error occurred:</p>
          <p>{error}</p>
        </div>
      )} */}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-2">
          <label
            htmlFor="installation"
            className="block text-sm font-medium text-slate-300 mb-2"
          >
            1. Select GitHub Account
          </label>
          <CustomSelect
            value={selectedInstallationId}
            onChange={(option) => {
              setRepositories([]);
              setRepo(""); // Clear selected repo when account changes
              setDocsPathInput("");
              setSelectedInstallationId(option.value);
            }}
            options={installations.map((i) => ({
              value: String(i.id),
              label: i.account.login,
            }))}
            placeholder="Select an account"
            isLoading={isLoadingInstallations && !installations.length}
            disabled={isLoadingInstallations || installations.length === 0}
          />
          <Link
            href="https://github.com/apps/fluentdocs-ai/installations/new"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 w-full px-4 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 border border-slate-700 hover:border-blue-500 text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800"
          >
            <Github className="w-4 h-4" />
            Manage Access
          </Link>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="repo"
            className="block text-sm font-medium text-slate-300 mb-2"
          >
            2. Select Repository
          </label>
          {initialData && repoChanged && (
            <div className="bg-yellow-900/20 border border-yellow-500/30 text-yellow-400 p-3 rounded-md mb-2">
              <p className="font-semibold">Warning:</p>
              <p>
                Changing your repository will reset your dashboard and its data.
              </p>
            </div>
          )}
          <CustomSelect
            value={repo}
            onChange={(option) => setRepo(option.value)}
            options={
              Array.isArray(repositories)
                ? repositories.map((r: Repository) => ({
                    value: r.name,
                    label: r.message ? `${r.name} (Not Accessible)` : r.name,
                    isDisabled: !!r.message,
                    installUrl: r.message
                      ? `https://github.com/apps/fluentdocs-ai/installations/new?repo_name=${encodeURIComponent(
                          r.name
                        )}`
                      : undefined,
                  }))
                : []
            }
            placeholder="Select or search for a repository"
            isLoading={isLoadingRepos}
            disabled={!selectedInstallationId || isLoadingRepos}
            isSearchable={true}
            onSearch={async (searchTerm: string) => {
              const results = await searchRepositories(searchTerm);
              return results.map((repo: any) => ({
                value: repo.value,
                label: repo.message
                  ? `${repo.label} (Not Accessible)`
                  : repo.label,
                isDisabled: !!repo.message,
                installUrl: repo.message
                  ? `https://github.com/apps/fluentdocs-ai/installations/new/permissions?target_id=${repo.ownerId}&repository_ids[]=${repo.id}`
                  : undefined,
              }));
            }}
          />
          <p className="text-xs text-slate-500 mt-2">
            The GitHub App must be installed on the repository you want to link.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="docsPath"
            className="block text-sm font-medium text-slate-300 mb-2"
          >
            3. Documentation Source
          </label>
          <input
            type="text"
            id="docsPath"
            value={isLoadingDocsPath ? "" : docsPathInput}
            onChange={(e) => setDocsPathInput(e.target.value)}
            placeholder={
              isLoadingDocsPath
                ? "Detecting documentation files..."
                : "e.g., /docs, README.md, docs/api.md"
            }
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
            disabled={isLoadingDocsPath}
          />
          <p className="text-xs text-slate-500 mt-2">
            Enter one or more documentation paths, separated by commas.
          </p>
        </div>

        <div className="space-y-3">
          <span className="block text-sm font-medium text-slate-300">
            4. Automation Mode
          </span>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="flex items-start gap-3 p-4 rounded-md border border-slate-700 cursor-pointer hover:border-slate-600 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-900/20 transition-all">
              <input
                type="radio"
                name="automationMode"
                value="suggest-only"
                checked={automationMode === "suggest-only"}
                onChange={() => setAutomationMode("suggest-only")}
                className="form-radio h-4 w-4 text-blue-600 bg-slate-800 border-slate-600 focus:ring-blue-500 mt-0.5"
              />
              <div>
                <h4 className="font-semibold text-white">Suggest Edits Only</h4>
                <p className="text-sm text-slate-400">
                  AI will only analyze code and suggest documentation updates
                  which can then be reviewed in the Diff editor before creating
                  a pull request.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-3 p-4 rounded-md border border-slate-700 cursor-pointer hover:border-slate-600 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-900/20 transition-all">
              <input
                type="radio"
                name="automationMode"
                value="pull-request"
                checked={automationMode === "pull-request"}
                onChange={() => setAutomationMode("pull-request")}
                className="form-radio h-4 w-4 text-blue-600 bg-slate-800 border-slate-600 focus:ring-blue-500 mt-0.5"
              />
              <div>
                <h4 className="font-semibold text-white">Pull Request Mode</h4>
                <p className="text-sm text-slate-400">
                  AI will create pull requests with suggested documentation
                  updates for you to review and merge.
                </p>
              </div>
            </label>
          </div>
        </div>

        {!initialData && (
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
                By continuing, you agree to allow FluentDocs to access your
                selected repository and create pull requests on your behalf.
              </span>
            </label>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full sm:w-auto disabled:bg-slate-600 disabled:cursor-not-allowed"
          disabled={!isFormValid || isLoading || (initialData && !hasChanges)}
        >
          <Github className="w-4 h-4 mr-2" />
          {isLoading
            ? "Saving..."
            : initialData
            ? "Save Changes"
            : "Complete Setup"}
        </Button>
      </form>
    </div>
  );
}

export default OnboardingForm;
