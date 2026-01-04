import Image from "next/image";
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  GitBranch,
  RefreshCw,
  Zap,
  ShieldCheck,
  Users,
  Code,
  Github,
  Terminal,
  Layout,
  Cpu,
  MessageSquare,
  LogOut,
} from "lucide-react";
import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter } from "next/router";

import Button from "../components/Button";
import SectionBadge from "../components/SectionBadge";
import FeatureCard from "../components/FeatureCard";
import BenefitCard from "../components/BenefitCard";
import PricingCard from "../components/PricingCard";
import Head from "next/head";
import Link from "next/link";

export default function Home() {
  const { data: session } = useSession();
  const [setupComplete, setSetupComplete] = useState<boolean | null>(null);
  const [hasInstallation, setHasInstallation] = useState<boolean | null>(null);
  const [userTier, setUserTier] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (session) {
      axios
        .get("/api/github/check-installation")
        .then((res) => {
          if (res.data.message === "Setup complete") {
            setSetupComplete(true);
            setHasInstallation(true);
            // router.push("/dashboard");
          } else if (res.data.message === "Installation found") {
            setHasInstallation(true);
            // router.push(
            //   `/dashboard?installation_id=${res.data.data.installationId}`
            // );
          } else {
            setHasInstallation(false);
          }
        })
        .catch(() => {
          setHasInstallation(false);
          setSetupComplete(false);
        });

      // Fetch user tier
      axios
        .get("/api/user/settings")
        .then((res) => {
          setUserTier(res.data.tier || "free");
        })
        .catch((err) => console.error("Error fetching user tier:", err));
    }
  }, [session]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Head>
        <title>FluentDocs: Automated Docs That Never Get Outdated</title>
      </Head>
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50">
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
          <div className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-blue-400 transition-colors"
            >
              Features
            </a>
            <a
              href="#comparison"
              className="text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-blue-400 transition-colors"
            >
              Comparison
            </a>
            <a
              href="#pricing"
              className="text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-blue-400 transition-colors"
            >
              Pricing
            </a>
          </div>
          <div className="flex items-center gap-3 px-3 py-1.5 bg-slate-900/50 rounded-full border border-slate-800/50">
            {session ? (
              <>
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
                  className="text-sm cursor-pointer font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                className="text-sm cursor-pointer font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 flex items-center dark:hover:text-gray-200"
                onClick={() => signIn("github")}
              >
                <Github className="w-4 h-4 mr-2" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-7xl z-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px]" />
          <div className="absolute top-20 right-1/4 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tight mb-6 leading-tight">
            Keep your documentation <br className="hidden lg:block" />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 via-cyan-400 to-blue-400 animate-gradient-x">
              in sync with code.
            </span>
          </h1>
          <p className="max-w-2xl mx-auto text-lg lg:text-xl text-slate-400 mb-10 leading-relaxed">
            FluentDocs automatically updates your developer
            documentation—including SDKs, guides, tutorials, and READMEs—as your
            code changes. Skip manual updates and focus on shipping.
          </p>

          <div className="max-w-md w-fit mx-auto mb-12">
            {session ? (
              setupComplete ? (
                <Button
                  // variant="glow"
                  className="sm:w-auto cursor-pointer whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => router.push("/dashboard")}
                >
                  <Layout className="w-4 h-4 mr-2" />
                  Go to Dashboard
                </Button>
              ) : hasInstallation ? (
                <Button
                  // variant="glow"
                  className="sm:w-auto cursor-pointer whitespace-nowrap bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => router.push(`/dashboard`)}
                >
                  <Github className="w-4 h-4 mr-2" />
                  Continue Setup
                </Button>
              ) : hasInstallation === null ? (
                <Button
                  // variant="glow"
                  className="sm:w-auto whitespace-nowrap bg-gray-600 text-white cursor-not-allowed"
                  disabled
                >
                  <Github className="w-4 h-4 mr-2" />
                  Checking installation...
                </Button>
              ) : (
                <a
                  href="https://github.com/apps/fluentdocs-ai"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    // variant="glow"
                    className="sm:w-auto cursor-pointer whitespace-nowrap bg-green-600 hover:bg-green-700 text-white"
                  >
                    <Github className="w-4 h-4 mr-2" />
                    Install GitHub App
                  </Button>
                </a>
              )
            ) : (
              <Button
                // variant="glow"
                className="sm:w-auto cursor-pointer whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => signIn("github")}
              >
                <Github className="w-4 h-4 mr-2" />
                Sign In to Install
              </Button>
            )}
          </div>

          {/* Tech Stack Icons */}
          <div className="flex justify-center items-center gap-8 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
            <div className="flex flex-col items-center gap-2">
              <Github className="w-8 h-8" />
              <span className="text-xs font-mono">GitHub</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Code className="w-8 h-8" />
              <span className="text-xs font-mono">VS Code</span>
            </div>
            <div className="w-px h-8 bg-slate-800"></div>
            <div className="flex flex-col items-center gap-2">
              <Cpu className="w-8 h-8" />
              <span className="text-xs font-mono">LLM Powered</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Section */}
      <section id="features" className="py-20 bg-slate-950 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <SectionBadge text="Features" />
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-4 mb-6">
              Everything you need to maintain <br />
              world-class documentation
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              FluentDocs integrates seamlessly into your existing workflow,
              handling the tedious parts of documentation so you can focus on
              coding.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={RefreshCw}
              title="Proactive Change Detection"
              description="Monitors every git push to identify outdated docs before they become technical debt. No manual triggers required."
            />
            <FeatureCard
              icon={Zap}
              title="Context-Aware Analysis"
              description="Understands the intent behind code changes to suggest meaningful updates, not just syntax fixes."
            />
            <FeatureCard
              icon={GitBranch}
              title="Cross-Repo Intelligence"
              description="Seamlessly links code in one repo to documentation in another. Perfect for microservices or separated wikis."
            />
            <FeatureCard
              icon={Layout}
              title="WYSIWYG Diff Editor"
              description="Review and edit AI suggestions in a rich-text visual editor. No complex git commands or raw markdown wrangling."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="One-Click PR Creation"
              description="Approve suggestions and automatically generate a Pull Request. Streamlines the entire maintenance workflow."
            />
            <FeatureCard
              icon={Terminal}
              title="Team Scalability"
              description="Enforce documentation consistency across your entire organization with automated audits and standardized AI-generated updates."
            />
          </div>
        </div>
      </section>

      {/* Comparison Section */}
      <section
        id="comparison"
        className="py-20 bg-slate-900/30 border-y border-slate-800/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <SectionBadge text="Comparison" />
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-4 mb-6">
              Why FluentDocs?
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              See how we stack up against copilots, manual workflows and other
              tools.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="p-4 text-slate-300 font-semibold border-b border-slate-800 min-w-[150px]">
                    Feature
                  </th>
                  <th className="p-4 text-blue-400 font-bold border-b border-slate-800 bg-blue-900/10 min-w-[180px]">
                    FluentDocs
                  </th>
                  <th className="p-4 text-slate-400 font-semibold border-b border-slate-800 min-w-[180px]">
                    AI Editors (Cursor/Copilot)
                  </th>
                  <th className="p-4 text-slate-400 font-semibold border-b border-slate-800 min-w-[180px]">
                    Static Sites (Docusaurus)
                  </th>
                  <th className="p-4 text-slate-400 font-semibold border-b border-slate-800 min-w-[180px]">
                    API Specs (Swagger)
                  </th>
                </tr>
              </thead>
              <tbody className="text-slate-300 divide-y divide-slate-800/50">
                <tr className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 font-medium text-slate-200">
                    Trigger
                    <p className="text-xs text-slate-500 font-normal mt-1">
                      How is the update triggered?
                    </p>
                  </td>
                  <td className="p-4 text-blue-300 bg-blue-900/5">
                    ✅ Auto (Git Push)
                  </td>
                  <td className="p-4 text-slate-400">❌ Manual Prompt</td>
                  <td className="p-4 text-slate-400">❌ Manual Build</td>
                  <td className="p-4 text-slate-400">⚠️ Build/Annotation</td>
                </tr>
                <tr className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 font-medium text-slate-200">
                    Discovery
                    <p className="text-xs text-slate-500 font-normal mt-1">
                      How are outdated docs found?
                    </p>
                  </td>
                  <td className="p-4 text-blue-300 bg-blue-900/5">
                    ✅ Proactive Scan
                  </td>
                  <td className="p-4 text-slate-400">❌ User must ask</td>
                  <td className="p-4 text-slate-400">❌ None</td>
                  <td className="p-4 text-slate-400">❌ None</td>
                </tr>
                <tr className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 font-medium text-slate-200">
                    Content Coverage
                    <p className="text-xs text-slate-500 font-normal mt-1">
                      What types of docs are covered?
                    </p>
                  </td>
                  <td className="p-4 text-blue-300 bg-blue-900/5">
                    ✅ Full (Onboarding, Guides & Tutorials, Migration etc.)
                  </td>
                  <td className="p-4 text-slate-400">✅ Same</td>
                  <td className="p-4 text-slate-400">⚠️ Structure Only</td>
                  <td className="p-4 text-slate-400">❌ API Reference Only</td>
                </tr>
                <tr className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 font-medium text-slate-200">
                    Context
                    <p className="text-xs text-slate-500 font-normal mt-1">
                      How much code context is used?
                    </p>
                  </td>
                  <td className="p-4 text-blue-300 bg-blue-900/5">
                    ✅ Semantic Knowledge Graph
                  </td>
                  <td className="p-4 text-slate-400">⚠️ Local / Open Files</td>
                  <td className="p-4 text-slate-400">❌ None</td>
                  <td className="p-4 text-slate-400">⚠️ Schema Only</td>
                </tr>
                <tr className="hover:bg-slate-800/30 transition-colors">
                  <td className="p-4 font-medium text-slate-200">
                    Workflow
                    <p className="text-xs text-slate-500 font-normal mt-1">
                      How do updates get applied?
                    </p>
                  </td>
                  <td className="p-4 text-blue-300 bg-blue-900/5">
                    ✅ Automated (Push → Review or PR)
                  </td>
                  <td className="p-4 text-slate-400">⚠️ Chat / Agent Mode </td>
                  <td className="p-4 text-slate-400">❌ Manual Edit</td>
                  <td className="p-4 text-slate-400">⚠️ Auto-gen (Limited)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Integration/How it works */}
      <section
        id="how-it-works"
        className="py-20 bg-slate-900/30 border-y border-slate-800/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:flex items-center justify-between gap-16">
            <div className="lg:w-1/2 mb-12 lg:mb-0">
              <SectionBadge text="Workflow" />
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
                Seamless Integration with your favorite tools.
              </h2>
              <p className="text-slate-400 text-lg mb-8 leading-relaxed">
                FluentDocs lives where you work. Connect our GitHub App to watch
                your repositories, or use the VS Code extension for instant
                feedback. We handle the boring stuff so you can focus on the
                build.
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-slate-900 rounded-xl border border-slate-800">
                  <Github className="w-8 h-8 text-white" />
                  <div>
                    <h4 className="text-white font-semibold">GitHub App</h4>
                    <p className="text-sm text-slate-400">
                      Auto-opens PRs with doc updates when code changes.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-slate-900 rounded-xl border border-slate-800">
                  <Code className="w-8 h-8 text-blue-400" />
                  <div>
                    <h4 className="text-white font-semibold">
                      VS Code Extension
                    </h4>
                    <p className="text-sm text-slate-400">
                      Suggests updates inline as you modify functions.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Abstract "Interface" Visualization */}
            <div className="lg:w-1/2 relative">
              <div className="absolute -inset-1 bg-linear-to-r from-blue-600 to-cyan-600 rounded-2xl blur opacity-20"></div>
              <div className="relative bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-2xl">
                <div className="flex items-center px-4 py-3 border-b border-slate-800 bg-slate-950">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50"></div>
                  </div>
                  <div className="ml-4 text-xs text-slate-500 font-mono">
                    fluent-docs-bot — Pull Request #42
                  </div>
                </div>
                <div className="p-6 font-mono text-sm">
                  <div className="text-slate-500 mb-2">
                    {/* Detected change in /src/auth.ts */}
                  </div>
                  <div className="text-blue-400 mb-4">
                    @FluentDocs suggests an update to README.md:
                  </div>

                  <div className="bg-slate-950 rounded p-4 border-l-4 border-green-500">
                    <div className="text-slate-400 line-through mb-1">
                      - The auth token expires after 24 hours.
                    </div>
                    <div className="text-green-400">
                      + The auth token expires after 7 days, or 30 days if
                      &apos;remember me&apos; is checked.
                    </div>
                  </div>

                  <div className="flex gap-3 mt-6">
                    <button className="px-3 py-1.5 bg-green-600/20 text-green-400 border border-green-600/30 rounded text-xs hover:bg-green-600/30 transition-colors">
                      Accept Change
                    </button>
                    <button className="px-3 py-1.5 bg-red-600/20 text-red-400 border border-red-600/30 rounded text-xs hover:bg-red-600/30 transition-colors">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section
        id="pricing"
        className="py-20 bg-slate-950 relative border-t border-slate-900"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <SectionBadge text="Pricing" />
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Simple, transparent pricing
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Choose the plan that fits your needs. Start for free and upgrade
              as you grow.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <PricingCard
              title="Free Forever"
              price="Free"
              description="Perfect for hobbyists and solo developers getting started."
              requiresKey={true}
              isActive={userTier === "free"}
              features={[
                {
                  text: "200 scan credits per month",
                  included: true,
                  note: "1 credit per document identified for potential updates",
                },
                {
                  text: "Diff editor for reviewing suggestions",
                  included: true,
                },
                {
                  text: "1 Workspace",
                  included: true,
                  note: "",
                },
                {
                  text: "Monorepo Docs Support",
                  included: true,
                  note: "Code and docs in same repository",
                },
                { text: "External Docs Support", included: false },
                { text: "Unlimited scan credits", included: false },
              ]}
              ctaText="Get Started"
              ctaVariant="outline"
            />
            <PricingCard
              title="Pro"
              price="$7"
              description="For professional developers and small teams needing more power."
              requiresKey={true}
              isActive={userTier === "pro"}
              highlighted={true}
              comingSoon={true}
              features={[
                { text: "Unlimited scan credits", included: true },
                {
                  text: "Diff editor for reviewing suggestions",
                  included: true,
                },
                { text: "3 Workspaces", included: true },
                // { text: "Monorepo Docs Support", included: true },
                {
                  text: "Monorepo and External Docs Support",
                  included: true,
                  note: "Docs live in thesame or external repository",
                },
              ]}
              ctaText="Upgrade to Pro"
              ctaVariant="glow"
            />
            <PricingCard
              title="Enterprise"
              price="$35"
              description="Complete solution for organizations. No API key required."
              requiresKey={false}
              isActive={userTier === "enterprise"}
              comingSoon={true}
              features={[
                {
                  text: "500 scan credits",
                  included: true,
                  note: "1 credit per document identified for potential updates",
                },
                {
                  text: "Diff editor for reviewing suggestions",
                  included: true,
                },
                { text: "10 Workspaces", included: true },

                {
                  text: "Monorepo and External Docs Support",
                  included: true,
                },
                { text: "Priority Support", included: true },
              ]}
              ctaText="Contact Sales"
              ctaVariant="outline"
            />
          </div>
        </div>
      </section>

      {/* Footer / CTA */}
      <footer className="bg-slate-950 pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4 pt-8 border-t border-slate-900">
          <div className="flex items-center gap-2">
            <Image
              src="/fluent-docs-icon.png"
              alt="FluentDocs Icon"
              width={25}
              height={25}
            />
            <span className="text-slate-300 font-semibold">FluentDocs</span>
          </div>
          <div className="text-slate-600 text-sm">
            © {new Date().getFullYear()} FluentDocs AI. All rights reserved.
          </div>
          <div className="flex gap-6 text-slate-500">
            {/* <a href="#" className="hover:text-blue-400 transition-colors">
              <Github className="w-5 h-5" />
            </a> */}
            <a
              href="https://x.com/dev_briggs"
              className="hover:text-blue-400 transition-colors"
              title="X"
            >
              {/* <span className="sr-only">X</span> */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                fill="#fff"
                viewBox="0 0 256 256"
              >
                <path d="M214.75,211.71l-62.6-98.38,61.77-67.95a8,8,0,0,0-11.84-10.76L143.24,99.34,102.75,35.71A8,8,0,0,0,96,32H48a8,8,0,0,0-6.75,12.3l62.6,98.37-61.77,68a8,8,0,1,0,11.84,10.76l58.84-64.72,40.49,63.63A8,8,0,0,0,160,224h48a8,8,0,0,0,6.75-12.29ZM164.39,208,62.57,48h29L193.43,208Z"></path>
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
