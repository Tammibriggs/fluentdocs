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

function Dashboard() {
  const { data: session } = useSession();
  const router = useRouter();

  const [repository, setRepository] = useState<{
    workspaceId: string;
    name: string;
    githubOwner: string;
    defaultBranch: string;
    docsPath: string[];
    automationMode: string;
    lastCommit: string;
    commitsProcessed: number;
    installationId: string;
    status: "active" | "deleted";
  } | null>(null);
  const [installationId, setInstallationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Memoize initialData to prevent unnecessary re-renders and useEffect triggers in OnboardingForm
  const memoizedInitialData = useMemo(() => {
    return repository
      ? {
          workspaceId: repository.workspaceId,
          repoName: repository.name,
          githubOwner: repository.githubOwner,
          docsPath: repository.docsPath,
          automationMode: repository.automationMode,
          installationId: repository.installationId,
        }
      : undefined;
  }, [
    repository?.workspaceId,
    repository?.name,
    repository?.githubOwner,
    repository?.docsPath,
    repository?.automationMode,
    repository?.installationId,
  ]);

  // Redirect to home page if user is not logged in
  useEffect(() => {
    if (session === null && !loading) {
      router.replace("/");
    }
  }, [session, loading, router]);

  // Fetch repository on initial mount
  useEffect(() => {
    console.log("Reached");
    const fetchInitialRepository = async () => {
      setLoading(true);
      try {
        const res = await axios.get("/api/dashboard/repository");
        if (res.data) {
          setRepository(res.data);
          setInstallationId(res.data.installationId || null);
        } else {
          setRepository(null);
          setInstallationId(null);
          setShowOnboarding(true);
        }
      } catch (err: any) {
        setRepository(null);
        setInstallationId(null);
        const shouldShowOnboarding =
          router.query.installation_id ||
          (axios.isAxiosError(err) && err.response?.status === 404);
        if (shouldShowOnboarding) {
          setShowOnboarding(true);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchInitialRepository();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync modal open/close with installation_id in URL
  useEffect(() => {
    if (router.query.installation_id && !showOnboarding) {
      setShowOnboarding(true);
    }
  }, [router.query.installation_id]);

  const openOnboarding = () => {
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
    setShowOnboarding(true);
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
    setShowOnboarding(false);
  };

  const handleOnboardingSuccess = () => {
    closeOnboarding();
    setLoading(true);
    // Refetch repository after onboarding or managing repository
    axios.get("/api/dashboard/repository").then((res) => {
      setRepository(res.data);
      setInstallationId(res.data.installationId || null);
      setLoading(false);
    });
    router.replace("/dashboard", undefined, { shallow: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Head>
        <title>Dashboard - FluentDocs</title>
      </Head>

      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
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
          {session && (
            <div className="flex items-center gap-6">
              <div className="hidden md:flex items-center gap-3 px-3 py-1.5 bg-slate-900/50 rounded-full border border-slate-800/50">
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
              </div>
              <Button
                variant="outline"
                onClick={() => signOut()}
                className="px-4! py-2! text-xs! font-semibold! border-slate-800! hover:bg-slate-900!"
              >
                Sign Out
              </Button>
            </div>
          )}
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
            {!showOnboarding && repository ? (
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
                      Dashboard
                    </h1>
                  </div>
                  <div className="flex items-center gap-3">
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
                  </div>
                </header>

                {repository.status === "deleted" && (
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

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column */}
                  <div className="lg:col-span-2 space-y-8">
                    <div className="border-slate-800/50  overflow-hidden">
                      <RecentActivity
                        automationMode={
                          repository.automationMode as
                            | "pull-request"
                            | "suggest-only"
                        }
                      />
                    </div>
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
                              Default Branch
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
                              Processed
                            </p>
                            <div className="flex items-center gap-2 text-slate-300">
                              <CheckCircle className="w-3 h-3 text-green-500" />
                              <span className="text-sm font-medium">
                                {repository.commitsProcessed} commits
                              </span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 mb-1">
                            Last Sync
                          </p>
                          <p
                            className="text-sm text-slate-300 truncate"
                            title={repository.lastCommit}
                          >
                            {repository.lastCommit}
                          </p>
                        </div>
                      </div>
                    </section>

                    {/* Documentation Panel */}
                    <section className="bg-slate-900/50 border border-slate-800/50 rounded-2xl p-6 hover:border-cyan-500/30 transition-colors">
                      <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-cyan-500" />
                        Documentation
                      </h2>
                      <div className="space-y-4">
                        <div>
                          <p className="text-xs text-slate-500 mb-2">
                            Monitored Paths
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {repository.docsPath.map((path) => (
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
                        onClick={openOnboarding}
                      >
                        MANAGE REPOSITORY
                      </Button>
                    </section>
                  </div>
                </div>
              </>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
