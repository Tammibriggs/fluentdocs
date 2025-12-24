import Head from "next/head";
import {
  GitBranch,
  CheckCircle,
  Settings,
  FileText,
  AlertCircle,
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
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans">
      <Head>
        <title>Dashboard - FluentDocs</title>
      </Head>

      {/* Navbar */}
      <nav className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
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
            <div className="flex items-center gap-4">
              <span className="text-sm text-slate-400 hidden sm:inline">
                Welcome, {session.user?.name}
              </span>
              <Image
                src={session.user?.image || "/default-avatar.png"}
                alt="User Avatar"
                width={32}
                height={32}
                className="rounded-full"
              />
              <Button
                variant="outline"
                onClick={() => signOut()}
                className="px-4! py-2! text-sm!"
              >
                Sign Out
              </Button>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="text-center">
            <p>Loading dashboard...</p>
          </div>
        ) : (
          <>
            {showOnboarding && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                <div className="bg-slate-950 rounded-xl shadow-xl p-8 max-w-2xl w-full relative">
                  <button
                    className="absolute top-4 right-4 text-slate-400 hover:text-white text-2xl"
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
                <h1 className="text-3xl font-bold text-white mb-8">
                  Dashboard
                </h1>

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
                      {/* <Button
                        variant="outline"
                        className="mt-4 border-red-700 text-red-300 hover:bg-red-950/30"
                        onClick={openOnboarding}
                      >
                        Add a New Repository
                      </Button> */}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column */}
                  <div className="lg:col-span-2 space-y-8">
                    <RecentActivity
                      automationMode={
                        repository.automationMode as
                          | "pull-request"
                          | "suggest-only"
                      }
                    />
                  </div>

                  {/* Right Column */}
                  <div className="space-y-8">
                    {/* Active Repository Panel */}
                    <section>
                      <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                        <GitBranch className="w-5 h-5 text-blue-400" />
                        Active Repository
                      </h2>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3 text-sm">
                        <p className="font-mono text-white">
                          {repository.githubOwner}/{repository.name}
                        </p>
                        <p className="text-slate-400">
                          <span className="font-semibold text-slate-300">
                            Branch:
                          </span>{" "}
                          {repository.defaultBranch}
                        </p>
                        <p className="text-slate-400">
                          <span className="font-semibold text-slate-300">
                            Last Commit:
                          </span>{" "}
                          {repository.lastCommit}
                        </p>
                        <p className="text-slate-400">
                          <span className="font-semibold text-slate-300">
                            Commits Processed:
                          </span>{" "}
                          {repository.commitsProcessed}
                        </p>
                      </div>
                    </section>

                    {/* Documentation Panel */}
                    <section>
                      <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-400" />
                        Documentation
                      </h2>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3 text-sm">
                        <p className="font-mono text-white">
                          {repository.docsPath.join(", ")}
                        </p>
                        <div className="flex items-center gap-2 text-green-400">
                          <CheckCircle className="w-4 h-4" />
                          <span>Up-to-date</span>
                        </div>
                      </div>
                    </section>

                    {/* Settings Panel */}
                    <section>
                      <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-blue-400" />
                        Settings
                      </h2>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={openOnboarding}
                        >
                          Manage Repository
                        </Button>
                      </div>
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
