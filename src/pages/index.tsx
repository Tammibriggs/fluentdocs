import Image from "next/image";
import React, { useState } from "react";
import {
  GitBranch,
  RefreshCw,
  Zap,
  ShieldCheck,
  Users,
  Code,
  CheckCircle2,
  ArrowRight,
  Github,
  Terminal,
  Layout,
  Cpu,
  MessageSquare,
} from "lucide-react";
import axios from "axios";

import Button from "../components/Button";
import SectionBadge from "../components/SectionBadge";
import FeatureCard from "../components/FeatureCard";
import BenefitCard from "../components/BenefitCard";
import Head from "next/head";

export default function Home() {
  // Hero form state
  const [heroEmail, setHeroEmail] = useState("");
  const [heroStatus, setHeroStatus] = useState("idle");
  const [heroErrorMsg, setHeroErrorMsg] = useState("");

  // Footer form state
  const [footerEmail, setFooterEmail] = useState("");
  const [footerStatus, setFooterStatus] = useState("idle");
  const [footerErrorMsg, setFooterErrorMsg] = useState("");

  const handleHeroSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!heroEmail) return;
    setHeroStatus("loading");
    setHeroErrorMsg("");
    try {
      const res = await axios.post("/api", { email: heroEmail });
      if (res.status === 201) {
        setHeroStatus("success");
        setHeroEmail("");
      } else {
        setHeroStatus("error");
        setHeroErrorMsg(res.data.message || "Something went wrong");
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setHeroStatus("error");
        setHeroErrorMsg(
          err.response?.data?.message || "Network error. Please try again."
        );
      } else {
        setHeroStatus("error");
        setHeroErrorMsg("An unexpected error occurred.");
      }
    }
  };

  const handleFooterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!footerEmail) return;
    setFooterStatus("loading");
    setFooterErrorMsg("");
    try {
      const res = await axios.post("/api", { email: footerEmail });
      if (res.status === 201) {
        setFooterStatus("success");
        setFooterEmail("");
      } else {
        setFooterStatus("error");
        setFooterErrorMsg(res.data.message || "Something went wrong");
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setFooterStatus("error");
        setFooterErrorMsg(
          err.response?.data?.message || "Network error. Please try again."
        );
      } else {
        setFooterStatus("error");
        setFooterErrorMsg("An unexpected error occurred.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Head>
        <title>FluentDocs: Automated Docs That Never Get Outdated</title>
      </Head>
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image
              src="/fluent-docs-icon.png"
              alt="FluentDocs Icon"
              width={32}
              height={32}
            />
            <span className="font-bold text-xl tracking-tight text-white">
              FluentDocs
            </span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <a
              href="#features"
              className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Integration
            </a>
            <a
              href="#benefits"
              className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
            >
              Benefits
            </a>
          </div>
          <Button
            variant="outline"
            className="px-4! py-2! text-sm! hidden sm:flex"
            onClick={() => {
              const el = document.getElementById("waitlist");
              if (el) {
                el.scrollIntoView({ behavior: "smooth" });
              }
            }}
          >
            Join Waitlist
          </Button>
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
          <SectionBadge text="Coming Soon" />
          <h1 className="text-5xl lg:text-7xl font-extrabold text-white tracking-tight mb-6 leading-tight">
            Keep your documentation <br className="hidden lg:block" />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-400 via-cyan-400 to-blue-400 animate-gradient-x">
              in sync with code.
            </span>
          </h1>
          <p className="max-w-2xl mx-auto text-lg lg:text-xl text-slate-400 mb-10 leading-relaxed">
            FluentDocs automatically detects code changes and updates your
            documentation using advanced AI. Stop writing docs manually and
            focus on shipping features.
          </p>

          {/* Waitlist Form - Hero */}
          <div className="max-w-md mx-auto mb-12">
            <form
              onSubmit={handleHeroSubmit}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="email"
                placeholder="Enter your email address"
                className="flex-1 px-4 py-3 rounded-lg bg-slate-900/80 border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-white placeholder-slate-500 outline-none transition-all"
                value={heroEmail}
                onChange={(e) => {
                  setHeroEmail(e.target.value);
                  if (heroStatus === "success") setHeroStatus("idle");
                }}
                required
              />
              <Button
                variant="glow"
                type="submit"
                className="sm:w-auto whitespace-nowrap"
              >
                {heroStatus === "loading"
                  ? "Joining..."
                  : heroStatus === "success"
                  ? "You're in!"
                  : "Get Early Access"}
                {heroStatus !== "loading" && heroStatus !== "success" && (
                  <ArrowRight className="w-4 h-4" />
                )}
              </Button>
            </form>
            {heroStatus === "success" && (
              <p className="mt-3 text-sm text-green-400 flex items-center justify-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4" /> Thanks! We&apos;ve added
                you to the priority waitlist.
              </p>
            )}
            {heroStatus === "error" && heroErrorMsg && (
              <p className="mt-3 text-sm text-red-400 flex items-center justify-center gap-2 animate-fade-in">
                {heroErrorMsg}
              </p>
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
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Docs That Keep Up
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Your documentation shouldn&apos;t be an afterthought. FluentDocs
              works in the background to ensure accuracy without slowing you
              down.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={RefreshCw}
              title="Automatic Updates"
              description="Detects PRs and commits, automatically suggesting precise edits to keep docs aligned with your codebase."
            />
            <FeatureCard
              icon={Zap}
              title="AI-Powered Suggestions"
              description="Uses context-aware LLMs to write readable, developer-friendly documentation that sounds like you wrote it."
            />
            <FeatureCard
              icon={GitBranch}
              title="Multi-Repo Support"
              description="Seamlessly links code in one repo to documentation in another. Perfect for microservices or separated wikis."
            />
            <FeatureCard
              icon={Layout}
              title="VS Code Extension"
              description="Get real-time documentation prompts and updates right in your editor while you're coding."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="HITL Approval"
              description="Stay in control with Human-in-the-Loop reviews. Approve, edit, or reject AI suggestions before they merge."
            />
            <FeatureCard
              icon={Terminal}
              title="Version Tracking"
              description="Maintain a detailed audit log of every AI-generated change to measure impact and ensure quality."
            />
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

      {/* Benefits & Audience */}
      <section id="benefits" className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <SectionBadge text="Value Proposition" />
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Built for solo developers and scaling teams
            </h2>
            <p className="text-slate-400">
              Whether you&apos;re a freelancer or an enterprise, outdated docs
              are a liability.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <BenefitCard
              target="Developers"
              icon={Terminal}
              items={[
                "Save hours on manual writing",
                "Reduce context switching",
                "Never forget to update a readme",
                "Focus on coding, not typing",
              ]}
            />
            <BenefitCard
              target="Teams & Orgs"
              icon={Users}
              items={[
                "Faster onboarding for new hires",
                "Better collaboration across repos",
                "Improved product adoption",
                "Standardized documentation style",
              ]}
            />
            <BenefitCard
              target="Users"
              icon={MessageSquare}
              items={[
                "Always accurate instructions",
                "Fewer support tickets created",
                "Smoother integration experience",
                "Increased trust in the product",
              ]}
            />
          </div>

          {/* <div className="mt-16 text-center">
            <p className="text-sm text-slate-500 uppercase tracking-widest font-semibold mb-6">
              Trusted By
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-slate-300">
              <span className="px-4 py-2 bg-slate-900 rounded-full border border-slate-800">
                Freelancers
              </span>
              <span className="px-4 py-2 bg-slate-900 rounded-full border border-slate-800">
                Dev Agencies
              </span>
              <span className="px-4 py-2 bg-slate-900 rounded-full border border-slate-800">
                Open Source Maintainers
              </span>
              <span className="px-4 py-2 bg-slate-900 rounded-full border border-slate-800">
                Startups
              </span>
            </div>
          </div> */}
        </div>
      </section>

      {/* Footer / CTA */}
      <footer className="bg-slate-950 border-t border-slate-900 pt-20 pb-10">
        <div id="waitlist" className="max-w-4xl mx-auto px-4 text-center mb-20">
          <h2 className="text-3xl font-bold text-white mb-6">
            Ready to automate your docs?
          </h2>
          <p className="text-slate-400 mb-8">
            Join the waitlist today and get early access to the VS Code
            extension.
          </p>

          <form
            onSubmit={handleFooterSubmit}
            className="max-w-md mx-auto flex flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              placeholder="Enter your work email"
              className="flex-1 px-4 py-3 rounded-lg bg-slate-900 border border-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-white placeholder-slate-500 outline-none transition-all"
              value={footerEmail}
              onChange={(e) => {
                setFooterEmail(e.target.value);
                if (footerStatus === "success") setFooterStatus("idle");
              }}
              required
            />
            <Button
              variant="primary"
              type="submit"
              className="w-full sm:w-auto"
            >
              {footerStatus === "loading"
                ? "Joining..."
                : footerStatus === "success"
                ? "You're in!"
                : "Join Waitlist"}
              {footerStatus !== "loading" && footerStatus !== "success" && (
                <ArrowRight className="w-4 h-4" />
              )}
            </Button>
          </form>
          {footerStatus === "success" && (
            <p className="mt-3 text-sm text-green-400 flex items-center justify-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4" /> Thanks! We&apos;ve added you
              to the priority waitlist.
            </p>
          )}
          {footerStatus === "error" && footerErrorMsg && (
            <p className="mt-3 text-sm text-red-400 flex items-center justify-center gap-2 animate-fade-in">
              {footerErrorMsg}
            </p>
          )}
        </div>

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
            <a href="#" className="hover:text-blue-400 transition-colors">
              <Github className="w-5 h-5" />
            </a>
            <a href="#" className="hover:text-blue-400 transition-colors">
              <span className="sr-only">Twitter</span>
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
