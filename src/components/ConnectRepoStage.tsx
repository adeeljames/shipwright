import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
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
    accent: '#7C3AED',
    softBg: 'rgba(237, 233, 254, 0.72)',
    repoUrl: 'https://github.com/langchain-ai/react-agent',
    summary: 'Python tool-calling agent built with LangGraph & LangChain.',
  },
  {
    label: 'MLflow Wine Quality Pipeline',
    category: 'ML Model',
    accent: '#0284C7',
    softBg: 'rgba(224, 242, 254, 0.72)',
    repoUrl: 'https://github.com/mlflow/mlflow-example',
    summary: 'Scikit-learn regression training and MLflow model packaging.',
  },
  {
    label: 'Next.js Portfolio Starter',
    category: 'Website',
    accent: '#DB2777',
    softBg: 'rgba(252, 231, 243, 0.72)',
    repoUrl: 'https://github.com/vercel/nextjs-portfolio-starter',
    summary: 'React & Next.js web application ready for containerization.',
  },
];

const WORKFLOW_OVERVIEW = [
  {
    step: '01',
    accent: '#0284C7',
    title: 'GitHub REST Scan',
    detail: 'Reads manifests, dependencies, entry points & source modules.',
  },
  {
    step: '02',
    accent: '#7C3AED',
    title: 'Classify & Target Cloud',
    detail: 'Confirms AI Agent, ML Model, or Website and selects cloud.',
  },
  {
    step: '03',
    accent: '#059669',
    title: 'Production Bundle & Diagram',
    detail: 'Generates Dockerfiles, IaC, change report & live topology.',
  },
];

const SCAN_PHASES = [
  'Connecting to GitHub REST API and resolving repository tree',
  'Reading package manifests, entry points, and source modules',
  'Detecting language runtime, exposed ports, and POC gaps',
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
  const [scanStepIdx, setScanStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      setScanStepIdx(0);
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    const p1 = setTimeout(() => setScanStepIdx(1), 1100);
    const p2 = setTimeout(() => setScanStepIdx(2), 2600);
    return () => {
      clearInterval(timer);
      clearTimeout(p1);
      clearTimeout(p2);
    };
  }, [isLoading]);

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

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.18 }}
          className="w-full max-w-xl glass-panel rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-blue-600">
                  Step 01 · Repository Analysis
                </div>
                <h2 className="text-lg font-bold text-slate-900 truncate">
                  Scanning {repoUrl.replace('https://github.com/', '')}
                </h2>
              </div>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
              {elapsedSec}s
            </span>
          </div>

          <div className="space-y-2.5">
            {SCAN_PHASES.map((label, idx) => {
              const done = idx < scanStepIdx;
              const active = idx === scanStepIdx;
              return (
                <div
                  key={label}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                    active
                      ? 'bg-blue-50/85 border-blue-200 text-slate-900'
                      : done
                        ? 'bg-emerald-50/75 border-emerald-200 text-slate-700'
                        : 'bg-white/50 border-slate-200/70 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono font-semibold tabular-nums shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {label}
                    </span>
                  </div>
                  {done ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : active ? (
                    <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0EA5E9]"
              initial={{ width: '15%' }}
              animate={{
                width:
                  scanStepIdx === 0
                    ? '35%'
                    : scanStepIdx === 1
                      ? '68%'
                      : '92%',
              }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10 lg:py-14 space-y-10"
    >
      <div>
        <p className="text-xs font-semibold text-blue-600 mb-2">
          Step 01 · GitHub Repository Ingestion
        </p>
        <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15] max-w-2xl [text-wrap:balance]">
          Turn your GitHub proof of concept into a{' '}
          <span className="bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0EA5E9] bg-clip-text text-transparent">
            production cloud
          </span>{' '}
          deployment.
        </h1>
        <p className="mt-3.5 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
          Provide your repository URL to inspect its source tree via the GitHub
          REST API. Shipwright detects your stack, generates cloud-ready
          Dockerfiles and manifests, documents every change, and builds an
          architecture diagram.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Bubble Glass Connection Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <label
              htmlFor="repo-url"
              className="block text-sm font-semibold text-slate-900 mb-2"
            >
              GitHub Repository URL or Slug
            </label>
            <div className="relative">
              <Github className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="repo-url"
                type="text"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                disabled={isLoading}
                className="w-full pl-10 pr-4 py-3 bg-white/85 border border-slate-200 rounded-2xl text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all disabled:opacity-60"
                required
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Supports full URLs or{' '}
              <span className="font-mono text-slate-700">owner/repo</span>{' '}
              shorthand.
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="text-xs font-medium text-violet-700 hover:text-violet-900 transition-colors cursor-pointer py-1"
            >
              {showAdvanced
                ? 'Hide branch & private repo token options'
                : '+ Optional: Specify branch or Personal Access Token (private repos)'}
            </button>

            {showAdvanced && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className="mt-4 pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                <div>
                  <label
                    htmlFor="repo-branch"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Branch Override
                  </label>
                  <div className="relative">
                    <GitBranch className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="repo-branch"
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="Auto (default branch)"
                      disabled={isLoading}
                      className="w-full pl-8 pr-3 py-2.5 bg-white/85 border border-slate-200 rounded-2xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="repo-pat"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    GitHub Personal Access Token
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="repo-pat"
                      type={showToken ? 'text' : 'password'}
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="ghp_... (in-memory only)"
                      disabled={isLoading}
                      autoComplete="off"
                      className="w-full pl-8 pr-9 py-2.5 bg-white/85 border border-slate-200 rounded-2xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((prev) => !prev)}
                      aria-label={showToken ? 'Hide token' : 'Show token'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                    >
                      {showToken ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="sm:col-span-2 text-[11px] text-slate-500 leading-relaxed">
                  Tokens are used solely for the immediate GitHub REST API read
                  request and are never logged or stored.
                </p>
              </motion.div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed"
            >
              <strong className="font-semibold text-rose-900">
                Scan failed:{' '}
              </strong>
              {error}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Reads manifests, entry points &amp; source modules
            </span>
            <button
              type="submit"
              disabled={isLoading || !repoUrl.trim()}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white text-sm font-semibold rounded-2xl hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
            >
              <span>Analyze Repository</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Right: Colorful Bubble Sample POCs */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Try a Sample Public POC
            </h2>
            <span className="text-xs text-slate-500">Live GitHub Repos</span>
          </div>

          <div className="space-y-3">
            {SAMPLE_REPOS.map((sample) => (
              <motion.button
                key={sample.repoUrl}
                type="button"
                disabled={isLoading}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.14 }}
                onClick={() => handleSelectSample(sample.repoUrl)}
                style={{ backgroundColor: sample.softBg }}
                className="w-full text-left p-4 rounded-2xl border border-white/90 shadow-sm hover:shadow-md transition-all flex items-start justify-between gap-3 cursor-pointer disabled:opacity-50 group backdrop-blur-md"
              >
                <div className="min-w-0">
                  <div
                    className="text-xs font-semibold mb-0.5"
                    style={{ color: sample.accent }}
                  >
                    {sample.category}
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {sample.label}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {sample.summary}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1.5 truncate">
                    {sample.repoUrl.replace('https://github.com/', '')}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Glass Workflow Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {WORKFLOW_OVERVIEW.map((item) => (
          <div
            key={item.step}
            className="glass-subtle rounded-2xl p-4 sm:p-5 space-y-1.5"
          >
            <div
              className="text-xs font-mono font-semibold tabular-nums"
              style={{ color: item.accent }}
            >
              {item.step}. {item.title}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
