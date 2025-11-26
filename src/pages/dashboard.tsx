import Head from "next/head";
import {
  GitBranch,
  CheckCircle,
  AlertCircle,
  Clock,
  Settings,
  BarChart2,
  FileText,
  GitPullRequest,
} from "lucide-react";
import Button from "../components/Button";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import axios from "axios";

export default function Dashboard() {
  const { data: session } = useSession();

  const [repository, setRepository] = useState<{
    name: string;
    githubOwner: string;
    defaultBranch: string;
    docsPath: string[];
    lastCommit: string;
    commitsProcessed: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRepository() {
      try {
        const res = await axios.get("/api/dashboard/repository");
        setRepository(res.data.data);
      } catch (err) {
        setRepository(null);
      } finally {
        setLoading(false);
      }
    }
    fetchRepository();
  }, []);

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
        <h1 className="text-3xl font-bold text-white mb-8">Dashboard</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Suggested Updates Queue */}
            <section>
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                Suggested Updates Queue
              </h2>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 text-center">
                <p className="text-slate-400">
                  No pending suggestions. Commits will be analyzed here.
                </p>
              </div>
            </section>

            {/* Pull Requests Panel */}
            <section>
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <GitPullRequest className="w-5 h-5 text-blue-400" />
                AI-Generated Pull Requests
              </h2>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 text-center">
                <p className="text-slate-400">
                  No pull requests have been created yet.
                </p>
              </div>
            </section>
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
                {loading ? (
                  <p className="text-slate-400">Loading...</p>
                ) : repository ? (
                  <>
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
                  </>
                ) : (
                  <p className="text-slate-400">No repository found.</p>
                )}
              </div>
            </section>

            {/* Documentation Panel */}
            <section>
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                Documentation
              </h2>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-3 text-sm">
                {loading ? (
                  <p className="text-slate-400">Loading...</p>
                ) : repository ? (
                  <>
                    <p className="font-mono text-white">
                      {repository.docsPath?.[0] || "/docs"}
                    </p>
                    <div className="flex items-center gap-2 text-green-400">
                      <CheckCircle className="w-4 h-4" />
                      <span>Up-to-date</span>
                    </div>
                  </>
                ) : (
                  <p className="text-slate-400">No documentation found.</p>
                )}
              </div>
            </section>

            {/* Settings Panel */}
            <section>
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <Settings className="w-5 h-5 text-blue-400" />
                Settings
              </h2>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
                <Button variant="outline" className="w-full">
                  Manage Repository
                </Button>
              </div>
            </section>

            {/* Analytics Panel */}
            {/* Analytics Panel (coming soon) */}
          </div>
        </div>
      </main>
    </div>
  );
}
