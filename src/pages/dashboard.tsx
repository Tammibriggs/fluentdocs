import Head from "next/head";
import {
  GitBranch,
  CheckCircle,
  Settings,
  FileText,
  AlertCircle,
  Github,
  Activity,
  ExternalLink,
  RefreshCw,
  Plus,
  LayoutGrid,
} from "lucide-react";
import Button from "../components/Button";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { useRouter } from "next/router";
import OnboardingForm from "@/components/OnboardingForm";
import RecentActivity from "@/components/RecentActivity";
import LLMSettingsModal from "@/components/LLMSettingsModal";

interface Workspace {
  workspaceId: string;
  name: string;
  repository: {
    name: string;
    githubOwner: string;
    docsPath: string[];
    installationId: string;
    status?: string;
    defaultBranch?: string;
    commitsProcessed?: number;
    lastCommit?: string;
  };
  automationMode: string;
}

function Dashboard() {
  const { data: session } = useSession();
  const router = useRouter();

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(
    null
  );
  const [installationId, setInstallationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLLMSettings, setShowLLMSettings] = useState(false);
  const [scanCredits, setScanCredits] = useState<number | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  // Derived state for onboarding visibility based on URL parameter
  const showOnboarding = !!router.query.installation_id;

  // Memoize initialData to prevent unnecessary re-renders and useEffect triggers in OnboardingForm
  const memoizedInitialData = useMemo(() => {
    if (!selectedWorkspaceId) return undefined;
    const workspace = workspaces.find(
      (w) => w.workspaceId === selectedWorkspaceId
    );
    if (!workspace || !workspace.repository) return undefined;

    return {
      workspaceId: workspace.workspaceId,
      name: workspace.name,
      repoName: workspace.repository.name,
      githubOwner: workspace.repository.githubOwner,
      docsPath: workspace.repository.docsPath,
      automationMode: workspace.automationMode,
      installationId: workspace.repository.installationId,
    };
  }, [selectedWorkspaceId, workspaces]);

  // Redirect to home page if user is not logged in
  useEffect(() => {
    if (session === null && !loading) {
      router.replace("/");
    }
  }, [session, loading, router]);

  // Fetch workspaces on initial mount
  useEffect(() => {
    const fetchWorkspaces = async () => {
      setLoading(true);
      try {
        const res = await axios.get("/api/dashboard/workspaces");
        if (res.data && res.data.length > 0) {
          setWorkspaces(res.data);
          // Select the first workspace by default if none selected
          if (!selectedWorkspaceId) {
            setSelectedWorkspaceId(res.data[0].workspaceId);
          }
        } else {
          setWorkspaces([]);
          if (!router.query.installation_id) {
            openOnboarding();
          }
        }
      } catch (err: unknown) {
        setWorkspaces([]);
        const shouldTriggerOnboarding =
          router.query.installation_id ||
          (axios.isAxiosError(err) && err.response?.status === 404);
        if (shouldTriggerOnboarding && !router.query.installation_id) {
          openOnboarding();
        }
      } finally {
        setLoading(false);
      }
    };
    fetchWorkspaces();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch user settings (credits)
  useEffect(() => {
    const fetchUserSettings = async () => {
      try {
        const res = await axios.get("/api/user/settings");
        setScanCredits(res.data.scanCredits);
        setHasApiKey(res.data.llmSettings?.hasApiKey);
      } catch (error) {
        console.error("Error fetching user settings:", error);
      }
    };
    if (session) {
      fetchUserSettings();
    }
  }, [session]);

  // Fetch repository on initial mount
  useEffect(() => {
    const fetchInitialRepository = async () => {
      // setLoading(true); // Don't set loading here as it conflicts with workspaces loading
      try {
        const res = await axios.get("/api/dashboard/repository");
        if (res.data) {
          // setRepository(res.data); // Removed as we use workspaces now
          setInstallationId(res.data.installationId || null);
        } else {
          // setRepository(null); // Removed
          setInstallationId(null);
          // Don't automatically show onboarding if we have workspaces but no "active" single repo context
          // The workspaces logic handles selection now.
        }
      } catch (err: unknown) {
        // setRepository(null); // Removed
        setInstallationId(null);
      } finally {
        // setLoading(false); // Don't set loading here
      }
    };
    fetchInitialRepository();
  }, []);

  const openOnboarding = (workspaceId?: string) => {
    if (workspaceId) {
      setSelectedWorkspaceId(workspaceId);
    } else {
      setSelectedWorkspaceId(null); // New workspace
    }
    // Use actual installationId if available, else fallback to "1"
    const id = installationId || "1";
    router.replace(
      {
        pathname: router.pathname,
        query: { ...router.query, installation_id: id },
      },
      undefined,
      { shallow: true }
    );
  };

  const closeOnboarding = () => {
    const { installation_id, ...rest } = router.query;
    router.replace(
      {
        pathname: router.pathname,
        query: rest,
      },
      undefined,
      { shallow: true }
    );
    // If we were creating a new workspace and cancelled, ensure we have a selected workspace if any exist
    if (!selectedWorkspaceId && workspaces.length > 0) {
      setSelectedWorkspaceId(workspaces[0].workspaceId);
    }
  };

  const handleOnboardingSuccess = () => {
    closeOnboarding();
    setLoading(true);
    // Refetch workspaces after onboarding or managing repository
    axios.get("/api/dashboard/workspaces").then((res) => {
      setWorkspaces(res.data);
      // If we just created a new workspace (selectedWorkspaceId was null), select the last one (assuming it's the new one)
      // Or if we edited one, keep it selected.
      if (!selectedWorkspaceId && res.data.length > 0) {
        // Ideally the API would return the created workspace ID, but for now we can pick the last one or just the first one
        setSelectedWorkspaceId(res.data[res.data.length - 1].workspaceId);
      }
      setLoading(false);
    });
    router.replace("/dashboard", undefined, { shallow: true });
  };

  const selectedWorkspace = workspaces.find(
    (w) => w.workspaceId === selectedWorkspaceId
  );
  const repository = selectedWorkspace?.repository;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Head>
        <title>Dashboard - FluentDocs</title>
      </Head>

      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-3 group">
              <Image
                src="/fluent-docs-icon.png"
                alt="FluentDocs Icon"
                width={32}
                height={32}
              />

              <span className="font-bold text-xl tracking-tight text-white">
                FluentDocs
              </span>
            </Link>

            {/* Workspace Selector */}
            {workspaces.length > 0 && (
              <div className="hidden md:flex items-center gap-2 border-l border-slate-800 pl-6">
                <div className="relative group">
                  <button className="flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors">
                    <LayoutGrid className="w-4 h-4" />
                    <span>{selectedWorkspace?.name || "Select Workspace"}</span>
                  </button>

                  {/* Dropdown */}
                  <div className="absolute top-full left-0 pt-2 w-56 hidden group-hover:block z-50">
                    <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-xl overflow-hidden">
                      <div className="p-1">
                        {workspaces.map((ws) => (
                          <button
                            key={ws.workspaceId}
                            onClick={() =>
                              setSelectedWorkspaceId(ws.workspaceId)
                            }
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                              selectedWorkspaceId === ws.workspaceId
                                ? "bg-blue-500/10 text-blue-400"
                                : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`}
                          >
                            <span className="truncate">{ws.name}</span>
                            {selectedWorkspaceId === ws.workspaceId && (
                              <CheckCircle className="w-3 h-3" />
                            )}
                          </button>
                        ))}
                        <div className="h-px bg-slate-800 my-1" />
                        <button
                          onClick={() => openOnboarding()}
                          className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-400 hover:bg-slate-800 hover:text-white transition-colors flex items-center gap-2"
                        >
                          <Plus className="w-3 h-3" />
                          New Workspace
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-6">
            {/* Credits Display */}
            {scanCredits !== null && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium border border-blue-100 dark:border-blue-800">
                <Activity className="w-4 h-4" />
                {scanCredits} Credits
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowLLMSettings(true)}
              className="hidden md:flex items-center gap-2 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <Settings className="w-4 h-4" />
              Settings
            </Button>

            {session && (
              <div className="flex items-center gap-3 px-3 py-1.5 bg-slate-900/50 rounded-full border border-slate-800/50">
                <Image
                  src={session.user?.image || "/default-avatar.png"}
                  alt="User Avatar"
                  width={24}
                  height={24}
                  className="rounded-full ring-1 ring-slate-700"
                />
                <span className="text-xs font-medium text-slate-300">
                  {session.user?.name}
                </span>
                <button
                  onClick={() => signOut()}
                  className="text-sm font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
            <p className="text-slate-400 font-medium animate-pulse">
              Syncing your workspace...
            </p>
          </div>
        ) : (
          <>
            {showOnboarding && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 max-w-2xl w-full relative animate-in fade-in zoom-in duration-200">
                  <button
                    className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"
                    onClick={closeOnboarding}
                    aria-label="Close"
                  >
                    &times;
                  </button>
                  <OnboardingForm
                    onSuccess={handleOnboardingSuccess}
                    initialData={memoizedInitialData}
                  />
                </div>
              </div>
            )}
            {!showOnboarding && selectedWorkspace ? (
              <>
                <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2 text-blue-400 mb-2">
                      <Activity className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-widest">
                        Workspace Overview
                      </span>
                    </div>
                    <h1 className="text-4xl font-extrabold text-white tracking-tight">
                      {selectedWorkspace.name}
                    </h1>
                  </div>
                  <div className="flex items-center gap-3">
                    {repository && (
                      <a
                        href={`https://github.com/${repository.githubOwner}/${repository.name}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-sm font-medium text-slate-300 transition-all"
                      >
                        <Github className="w-4 h-4" />
                        View on GitHub
                        <ExternalLink className="w-3 h-3 opacity-50" />
                      </a>
                    )}
                  </div>
                </header>

                {repository?.status === "deleted" && (
                  <div className="mb-8 bg-red-950/40 border border-red-900/60 rounded-lg p-6 flex gap-4">
                    <AlertCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-lg font-semibold text-red-300 mb-2">
                        Repository No Longer Monitored
                      </h3>
                      <p className="text-red-200 text-sm mb-3">
                        The repository{" "}
                        <span className="font-mono font-semibold">
                          {repository.githubOwner}/{repository.name}
                        </span>{" "}
                        is no longer being monitored. This could have happened
                        because:
                      </p>
                      <ul className="text-red-200 text-sm space-y-1 ml-4 list-disc">
                        <li>The repository was deleted on GitHub</li>
                        <li>The GitHub App was uninstalled</li>
                        <li>
                          The repository was removed from the GitHub App
                          installation
                        </li>
                        <li>You no longer have access to the repository</li>
                      </ul>
                    </div>
                  </div>
                )}

                {hasApiKey === false && (
                  <div className="mb-8 bg-amber-950/40 border border-amber-900/60 rounded-lg p-6 flex gap-4">
                    <AlertCircle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-amber-300 mb-2">
                        LLM API Key Required
                      </h3>
                      <p className="text-amber-200 text-sm mb-4">
                        Your workspace is currently inactive. Push events will
                        not be processed until you provide an LLM API key in the
                        settings.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowLLMSettings(true)}
                        className="border-amber-800 text-amber-300 hover:bg-amber-900/30"
                      >
                        Configure API Key
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column */}
                  <div className=" lg:col-span-2 space-y-8 border-slate-800/50  overflow-hidden">
                    <RecentActivity
                      automationMode={
                        selectedWorkspace.automationMode as
                          | "pull-request"
                          | "suggest-only"
                      }
                      workspaceId={selectedWorkspace.workspaceId}
                    />
                  </div>

                  {/* Right Column */}
                  <div className="space-y-6">
                    {/* Active Repository Panel */}
                    <section className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 hover:border-blue-500/30 transition-colors group">
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                          <GitBranch className="w-4 h-4 text-blue-500" />
                          Repository
                        </h2>
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold border border-blue-500/20">
                          ACTIVE
                        </span>
                      </div>
                      {repository ? (
                        <div className="space-y-4">
                          <div>
                            <p className="text-xs text-slate-500 mb-1">
                              Full Name
                            </p>
                            <p className="font-mono text-sm text-white bg-slate-950/50 p-2 rounded border border-slate-800/50">
                              {repository.githubOwner}/{repository.name}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-slate-500 mb-1">
                                Branch
                              </p>
                              <div className="flex items-center gap-2 text-slate-300">
                                <GitBranch className="w-3 h-3 opacity-50" />
                                <span className="text-sm font-medium">
                                  {repository.defaultBranch}
                                </span>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500 mb-1">
                                Last Sync
                              </p>
                              <p
                                className="text-sm text-slate-300 truncate"
                                title={
                                  repository.lastCommit &&
                                  repository.lastCommit !== "Never"
                                    ? new Date(
                                        repository.lastCommit
                                      ).toLocaleString()
                                    : repository.lastCommit
                                }
                              >
                                {repository.lastCommit &&
                                repository.lastCommit !== "Never"
                                  ? new Date(
                                      repository.lastCommit
                                    ).toLocaleDateString()
                                  : repository.lastCommit}
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-slate-500 text-sm">
                          No repository connected.
                        </div>
                      )}
                    </section>

                    {/* Documentation Panel */}
                    <section className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 hover:border-cyan-500/30 transition-colors">
                      <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-cyan-500" />
                        Documentation
                      </h2>
                      {repository ? (
                        <div className="space-y-4">
                          <div>
                            <p className="text-xs text-slate-500 mb-2">
                              Monitored Paths
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {repository.docsPath.map((path: string) => (
                                <span
                                  key={path}
                                  className="px-2 py-1 bg-slate-950 border border-slate-800 rounded text-[11px] font-mono text-slate-400"
                                >
                                  {path}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="pt-2 flex items-center gap-2 text-green-400 bg-green-500/5 p-3 rounded-lg border border-green-500/10">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-xs font-semibold">
                              All docs are currently in sync
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-slate-500 text-sm">
                          No documentation paths configured.
                        </div>
                      )}
                    </section>

                    {/* Settings Panel */}
                    <section className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6">
                      <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                        <Settings className="w-4 h-4 text-slate-500" />
                        Configuration
                      </h2>
                      <Button
                        variant="outline"
                        className="w-full py-2.5! text-xs! font-bold! border-slate-800! hover:bg-slate-800! hover:text-white! transition-all"
                        onClick={() =>
                          openOnboarding(selectedWorkspace.workspaceId)
                        }
                      >
                        MANAGE WORKSPACE
                      </Button>
                    </section>
                  </div>
                </div>
              </>
            ) : null}
          </>
        )}
      </main>

      <LLMSettingsModal
        isOpen={showLLMSettings}
        onClose={() => setShowLLMSettings(false)}
        onSuccess={() => setHasApiKey(true)}
      />
    </div>
  );
}

export default Dashboard;
