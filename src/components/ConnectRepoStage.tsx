import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  GitBranch,
  Github,
  KeyRound,
  Loader2,
} from 'lucide-react';

interface ConnectRepoStageProps {
  initialRepoUrl: string;
  isLoading: boolean;
  error: string | null;
  onAnalyze: (params: {
    repoUrl: string;
    branch: string;
    token: string;
  }) => void;
}

const SAMPLE_REPOS = [
  {
    label: 'LangGraph ReAct Agent',
    category: 'AI Agent',
    repoUrl: 'https://github.com/langchain-ai/react-agent',
    summary: 'Python tool-calling agent built with LangGraph & LangChain.',
  },
  {
    label: 'MLflow Wine Quality Pipeline',
    category: 'ML Model',
    repoUrl: 'https://github.com/mlflow/mlflow-example',
    summary: 'Scikit-learn regression training and MLflow model packaging.',
  },
  {
    label: 'Next.js Portfolio Starter',
    category: 'Website',
    repoUrl: 'https://github.com/vercel/nextjs-portfolio-starter',
    summary: 'React & Next.js web application ready for containerization.',
  },
];

const WORKFLOW_OVERVIEW = [
  {
    step: '01',
    title: 'GitHub REST Scan',
    detail: 'Reads manifests, dependencies, entry points & source modules.',
  },
  {
    step: '02',
    title: 'Classify & Target Cloud',
    detail: 'Confirms AI Agent, ML Model, or Website and selects cloud.',
  },
  {
    step: '03',
    title: 'Production Bundle & Diagram',
    detail: 'Generates Dockerfiles, IaC, change report & live topology.',
  },
];

export function ConnectRepoStage({
  initialRepoUrl,
  isLoading,
  error,
  onAnalyze,
}: ConnectRepoStageProps) {
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl);
  const [branch, setBranch] = useState('');
  const [token, setToken] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showToken, setShowToken] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim() || isLoading) return;
    onAnalyze({
      repoUrl: repoUrl.trim(),
      branch: branch.trim(),
      token: token.trim(),
    });
  };

  const handleSelectSample = (sampleUrl: string) => {
    setRepoUrl(sampleUrl);
    if (!isLoading) {
      onAnalyze({ repoUrl: sampleUrl, branch: '', token: token.trim() });
    }
  };

  return (
    <div className="hero-atmosphere flex-1">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 lg:py-14 space-y-10"
      >
        <div>
          <p className="text-xs font-medium text-[#38BDF8] mb-2">
            Step 01 · GitHub Repository Ingestion
          </p>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F1F5F9] max-w-2xl [text-wrap:balance]">
            Turn your GitHub proof of concept into a production cloud
            deployment.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#94A3B8] max-w-2xl leading-relaxed">
            Provide your repository URL to inspect its source tree via the
            GitHub REST API. Shipwright detects your stack, generates
            cloud-ready Dockerfiles and manifests, documents every change, and
            researches a live architecture diagram.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: Primary Connection Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-[#0F141B] border border-[#212A36] rounded-lg p-5 sm:p-6 space-y-5"
          >
            <div>
              <label
                htmlFor="repo-url"
                className="block text-sm font-medium text-[#F1F5F9] mb-2"
              >
                GitHub Repository URL or Slug
              </label>
              <div className="relative">
                <Github className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="repo-url"
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repository"
                  disabled={isLoading}
                  className="w-full pl-10 pr-4 py-3 bg-[#090C10] border border-[#212A36] rounded-md text-sm font-mono text-[#F1F5F9] placeholder-[#475569] focus:outline-none focus:border-[#38BDF8] transition-colors disabled:opacity-60"
                  required
                />
              </div>
              <p className="mt-1.5 text-xs text-[#64748B]">
                Supports full URLs or{' '}
                <span className="font-mono text-[#94A3B8]">owner/repo</span>{' '}
                shorthand.
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] transition-colors cursor-pointer py-1"
              >
                {showAdvanced
                  ? 'Hide branch & private repo token options'
                  : '+ Optional: Specify branch or Personal Access Token (private repos)'}
              </button>

              {showAdvanced && (
                <div className="mt-4 pt-4 border-t border-[#212A36] grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="repo-branch"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      Branch Override
                    </label>
                    <div className="relative">
                      <GitBranch className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="repo-branch"
                        type="text"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        placeholder="Auto (default branch)"
                        disabled={isLoading}
                        className="w-full pl-8 pr-3 py-2.5 bg-[#090C10] border border-[#212A36] rounded-md text-xs font-mono text-[#F1F5F9] placeholder-[#475569] focus:outline-none focus:border-[#38BDF8]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="repo-pat"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      GitHub Personal Access Token
                    </label>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="repo-pat"
                        type={showToken ? 'text' : 'password'}
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="ghp_... (in-memory only)"
                        disabled={isLoading}
                        autoComplete="off"
                        className="w-full pl-8 pr-9 py-2.5 bg-[#090C10] border border-[#212A36] rounded-md text-xs font-mono text-[#F1F5F9] placeholder-[#475569] focus:outline-none focus:border-[#38BDF8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken((prev) => !prev)}
                        aria-label={showToken ? 'Hide token' : 'Show token'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1] cursor-pointer p-1"
                      >
                        {showToken ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="sm:col-span-2 text-[11px] text-[#64748B] leading-relaxed">
                    Tokens are used solely for the immediate GitHub REST API
                    read request and are never logged or stored.
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-md bg-[#DC2626]/10 border border-[#DC2626]/40 text-xs text-[#FCA5A5] leading-relaxed"
              >
                <strong className="font-semibold text-[#F87171]">
                  Scan failed:{' '}
                </strong>
                {error}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="text-xs text-[#64748B]">
                Reads manifests, entry points &amp; source modules
              </span>
              <button
                type="submit"
                disabled={isLoading || !repoUrl.trim()}
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] bg-[#38BDF8] text-[#090C10] text-sm font-semibold rounded-md hover:bg-[#7DD3FC] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Scanning Repository...</span>
                  </>
                ) : (
                  <>
                    <span>Analyze Repository</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right: Curated Public Sample POCs */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F1F5F9]">
                Try a Sample Public POC
              </h2>
              <span className="text-xs text-[#64748B]">Live GitHub Repos</span>
            </div>

            <div className="divide-y divide-[#212A36] bg-[#0F141B] border border-[#212A36] rounded-lg overflow-hidden">
              {SAMPLE_REPOS.map((sample) => (
                <button
                  key={sample.repoUrl}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSelectSample(sample.repoUrl)}
                  className="w-full text-left p-4 hover:bg-[#161D27] transition-colors flex items-start justify-between gap-3 cursor-pointer disabled:opacity-50"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-[#38BDF8] font-medium mb-0.5">
                      {sample.category}
                    </div>
                    <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                      {sample.label}
                    </div>
                    <div className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                      {sample.summary}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] mt-1.5 truncate">
                      {sample.repoUrl.replace('https://github.com/', '')}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Workflow Strip */}
        <div className="pt-4 border-t border-[#212A36] grid grid-cols-1 md:grid-cols-3 gap-6">
          {WORKFLOW_OVERVIEW.map((item) => (
            <div key={item.step} className="space-y-1.5">
              <div className="text-xs font-mono text-[#38BDF8] tabular-nums">
                {item.step}. {item.title}
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
