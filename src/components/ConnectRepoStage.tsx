import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ClipboardPaste,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Layers,
  Loader2,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

interface ConnectRepoStageProps {
  initialRepoUrl: string;
  isLoading: boolean;
  error: string | null;
  focusTrigger: number;
  onAnalyze: (params: {
    repoUrl: string;
    branch: string;
    token: string;
  }) => void;
}

const SAMPLE_REPOS = [
  {
    name: 'langchain-ai/react-agent',
    category: 'AI Agent',
    summary: 'LangGraph ReAct tool-calling agent',
    repoUrl: 'https://github.com/langchain-ai/react-agent',
  },
  {
    name: 'mlflow/mlflow-example',
    category: 'ML Model',
    summary: 'Scikit-learn training & packaging',
    repoUrl: 'https://github.com/mlflow/mlflow-example',
  },
  {
    name: 'vercel/nextjs-portfolio-starter',
    category: 'Website',
    summary: 'Next.js full-stack web application',
    repoUrl: 'https://github.com/vercel/nextjs-portfolio-starter',
  },
];

const WORKFLOW_CAPABILITIES = [
  {
    step: '01',
    icon: Terminal,
    title: 'Direct GitHub Tree Scan',
    description:
      'Reads manifests, dependencies, entry points, exposed ports, and environment variables directly through the GitHub REST API.',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Cloud-Specific Hardening',
    description:
      'Produces multi-stage Dockerfiles, health endpoints, CI/CD workflows, and IaC manifests tailored for GCP, Azure, AWS, or Oracle.',
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Web-Grounded Architecture',
    description:
      'Researches current deployment blueprints for your detected stack and draws an interactive, exportable node-and-edge topology.',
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
  focusTrigger,
  onAnalyze,
}: ConnectRepoStageProps) {
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl);
  const [branch, setBranch] = useState('');
  const [token, setToken] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [scanStepIdx, setScanStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [justFocused, setJustFocused] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const showcaseRef = useRef<HTMLDivElement>(null);

  const scrollAndFocusInput = () => {
    inputRef.current?.focus({ preventScroll: true });
    if (showcaseRef.current) {
      showcaseRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
    setJustFocused(true);
    setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 260);
    setTimeout(() => setJustFocused(false), 1400);
  };

  useEffect(() => {
    if (focusTrigger > 0) {
      scrollAndFocusInput();
    }
  }, [focusTrigger]);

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

  const handlePasteButtonClick = async () => {
    setPasteNotice(null);
    inputRef.current?.focus({ preventScroll: true });
    try {
      if (!navigator.clipboard?.readText) {
        setPasteNotice('Press Ctrl+V (or Cmd+V) in the field to paste.');
        return;
      }
      const text = await navigator.clipboard.readText();
      const cleaned = text.trim();
      if (cleaned) {
        setRepoUrl(cleaned);
      } else {
        setPasteNotice('Clipboard is empty. Copy a GitHub URL and try again.');
      }
    } catch {
      setPasteNotice(
        'Clipboard access blocked by browser — press Ctrl+V or Cmd+V directly in the input.'
      );
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white py-16 sm:py-24 px-5 sm:px-10">
        <div className="max-w-2xl mx-auto">
          <div className="cobalt-pixel-canvas p-6 sm:p-10 rounded-[4px]">
            <div className="bg-white rounded-[4px] border border-[#EAEAEA] shadow-2xl p-6 sm:p-8 space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#EAEAEA] pb-5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 bg-[#0A0A0A] text-white rounded-[2px] flex items-center justify-center shrink-0">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#2563EB]">
                      Step 01 · Repository Analysis
                    </div>
                    <h2 className="font-editorial text-xl sm:text-2xl text-[#0A0A0A] truncate mt-0.5">
                      Scanning {repoUrl.replace('https://github.com/', '')}
                    </h2>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#71717A] tabular-nums shrink-0 pt-1">
                  {elapsedSec}s
                </span>
              </div>

              <div className="divide-y divide-[#EAEAEA] border border-[#EAEAEA]">
                {SCAN_PHASES.map((label, idx) => {
                  const done = idx < scanStepIdx;
                  const active = idx === scanStepIdx;
                  return (
                    <div
                      key={label}
                      className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'bg-[#FAFAFA] text-[#0A0A0A]'
                          : done
                            ? 'bg-white text-[#52525B]'
                            : 'bg-white text-[#A1A1AA]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono font-medium tabular-nums shrink-0">
                          0{idx + 1}.
                        </span>
                        <span className="text-xs sm:text-sm truncate">
                          {label}
                        </span>
                      </div>
                      {done ? (
                        <Check className="w-4 h-4 text-[#059669] shrink-0" />
                      ) : active ? (
                        <Loader2 className="w-4 h-4 text-[#2563EB] animate-spin shrink-0" />
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="h-1 w-full bg-[#F4F4F5] overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-500"
                  style={{
                    width:
                      scanStepIdx === 0
                        ? '35%'
                        : scanStepIdx === 1
                          ? '68%'
                          : '92%',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="px-5 sm:px-10 lg:px-14 pt-12 sm:pt-16 pb-12 sm:pb-16">
        <div className="max-w-4xl">
          <div className="flex items-center gap-2 text-xs text-[#52525B] mb-5">
            <span
              aria-hidden="true"
              className="w-4 h-4 bg-[#2563EB] text-white font-mono text-[10px] font-semibold flex items-center justify-center rounded-[2px]"
            >
              S
            </span>
            <span>GitHub REST API · Cloud Architecture Synthesis</span>
          </div>

          <h1 className="font-editorial text-[36px] sm:text-[48px] lg:text-[56px] font-normal tracking-[-0.025em] leading-[1.08] text-[#0A0A0A] max-w-3xl [text-wrap:balance]">
            Turn Proof-of-Concept Repos into Production Cloud
          </h1>

          <p className="mt-5 text-[15px] sm:text-base text-[#52525B] max-w-xl leading-relaxed">
            Connect any GitHub repository to analyze your codebase, classify the
            workload, and generate production Dockerfiles, cloud manifests,
            change reports, and grounded architecture diagrams.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={scrollAndFocusInput}
              className="px-5 py-3 bg-[#0A0A0A] text-white text-[11px] font-mono font-medium uppercase tracking-[0.08em] rounded-[2px] hover:bg-[#2563EB] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>Connect Repository</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectSample(SAMPLE_REPOS[0].repoUrl)}
              className="px-5 py-3 bg-white text-[#0A0A0A] border border-[#E5E7EB] text-[11px] font-mono font-medium uppercase tracking-[0.08em] rounded-[2px] hover:border-[#0A0A0A] transition-colors whitespace-nowrap cursor-pointer"
            >
              Try Sample Agent POC
            </button>
          </div>
        </div>

        {/* Focal Anchor: Cobalt Blue Pixel Matrix Container + Floating White Command Card */}
        <div
          id="inspect-repo"
          ref={showcaseRef}
          className="mt-10 sm:mt-12 scroll-mt-24 cobalt-pixel-canvas p-5 sm:p-10 lg:p-14 rounded-[2px]"
        >
          <form
            onSubmit={handleSubmit}
            className="max-w-3xl mx-auto bg-white rounded-[6px] border border-white/80 shadow-2xl p-5 sm:p-7 space-y-4"
          >
            <div className="flex items-center justify-between gap-4">
              <label
                htmlFor="repo-url"
                className="text-xs font-medium text-[#52525B]"
              >
                Inspect GitHub Repository
              </label>
              <span className="text-[11px] font-mono text-[#71717A]">
                Public URL or owner/repo
              </span>
            </div>

            <div className="flex items-stretch gap-2">
              <input
                ref={inputRef}
                id="repo-url"
                name="repoUrl"
                type="text"
                inputMode="url"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={repoUrl}
                onChange={(e) => {
                  setPasteNotice(null);
                  setRepoUrl(e.target.value);
                }}
                onPaste={(e) => {
                  const pasted = e.clipboardData?.getData('text');
                  if (!pasted) return;
                  const input = e.currentTarget;
                  const start = input.selectionStart ?? 0;
                  const end = input.selectionEnd ?? repoUrl.length;
                  // Clean accidental surrounding whitespace/newlines cleanly
                  const cleaned = pasted.replace(/[\r\n]+/g, '').trim();
                  if (cleaned !== pasted) {
                    e.preventDefault();
                    const nextVal =
                      repoUrl.slice(0, start) + cleaned + repoUrl.slice(end);
                    setRepoUrl(nextVal);
                  }
                  setPasteNotice(null);
                }}
                placeholder="https://github.com/owner/repository"
                disabled={isLoading}
                className={`flex-1 min-w-0 px-4 py-3 text-sm sm:text-base text-[#0A0A0A] placeholder-[#A1A1AA] bg-[#FAFAFA] border rounded-[2px] focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20 font-mono transition-all ${
                  justFocused
                    ? 'border-[#2563EB] ring-2 ring-[#2563EB]/25 bg-white'
                    : 'border-[#D4D4D8]'
                }`}
                required
              />
              <button
                type="button"
                onClick={handlePasteButtonClick}
                title="Paste URL from clipboard"
                className="px-3.5 py-3 border border-[#D4D4D8] bg-white hover:border-[#0A0A0A] text-xs font-mono text-[#0A0A0A] rounded-[2px] flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-[#2563EB]" />
                <span className="hidden sm:inline">Paste</span>
              </button>
            </div>

            {pasteNotice && (
              <p className="text-[11px] font-mono text-[#52525B]">
                {pasteNotice}
              </p>
            )}

            {showAdvanced && (
              <div className="pt-4 border-t border-[#EAEAEA] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="repo-branch"
                    className="block text-[11px] font-mono uppercase tracking-[0.06em] text-[#52525B] mb-1.5"
                  >
                    Branch Override
                  </label>
                  <div className="relative">
                    <GitBranch className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="repo-branch"
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="Auto (default branch)"
                      disabled={isLoading}
                      className="w-full pl-8 pr-3 py-2 bg-[#FAFAFA] border border-[#E5E7EB] rounded-[2px] text-xs font-mono text-[#0A0A0A] placeholder-[#A1A1AA] focus:outline-none focus:border-[#0A0A0A]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="repo-pat"
                    className="block text-[11px] font-mono uppercase tracking-[0.06em] text-[#52525B] mb-1.5"
                  >
                    Private Repo Token (In-Memory)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="repo-pat"
                      type={showToken ? 'text' : 'password'}
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="ghp_..."
                      disabled={isLoading}
                      autoComplete="off"
                      className="w-full pl-8 pr-9 py-2 bg-[#FAFAFA] border border-[#E5E7EB] rounded-[2px] text-xs font-mono text-[#0A0A0A] placeholder-[#A1A1AA] focus:outline-none focus:border-[#0A0A0A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((prev) => !prev)}
                      aria-label={showToken ? 'Hide token' : 'Show token'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer p-1"
                    >
                      {showToken ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-[2px] text-xs text-[#991B1B] leading-relaxed"
              >
                <strong className="font-semibold">Scan failed: </strong>
                {error}
              </div>
            )}

            <div className="pt-3 border-t border-[#F4F4F5] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="px-3 py-1.5 border border-[#E5E7EB] rounded-[2px] text-xs text-[#52525B] hover:text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors cursor-pointer"
              >
                {showAdvanced
                  ? 'Hide Branch & Token'
                  : 'Branch / Private Token'}
              </button>

              <button
                type="submit"
                disabled={isLoading || !repoUrl.trim()}
                aria-label="Analyze repository"
                className="px-4 py-2.5 bg-[#0A0A0A] text-white text-[11px] font-mono uppercase tracking-[0.08em] rounded-[2px] hover:bg-[#2563EB] transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Analyze</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Sample Repositories Strip (clean editorial horizontal grid) */}
      <section
        aria-label="Sample public GitHub repositories"
        className="border-t border-[#EAEAEA] px-5 sm:px-10 lg:px-14 py-8"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#71717A] shrink-0">
            Quick-Start Public POCs
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 flex-1 max-w-4xl">
            {SAMPLE_REPOS.map((sample) => (
              <button
                key={sample.repoUrl}
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectSample(sample.repoUrl)}
                className="group text-left py-1 cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center gap-2 text-xs text-[#71717A]">
                  <span>{sample.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="group-hover:text-[#2563EB] transition-colors">
                    Run scan
                  </span>
                </div>
                <div className="text-sm font-semibold text-[#0A0A0A] group-hover:text-[#2563EB] transition-colors font-mono truncate mt-0.5">
                  {sample.name}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* High-Contrast Pure Black Section (exact match to screenshot's black band) */}
      <section className="bg-[#050507] text-white px-5 sm:px-10 lg:px-14 py-16 sm:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-[#A1A1AA] mb-5">
            <span
              aria-hidden="true"
              className="w-2.5 h-1.5 bg-[#2563EB] inline-block"
            />
            <span>THE WORKFLOW</span>
          </div>

          <h2 className="font-editorial text-[30px] sm:text-[42px] font-normal tracking-[-0.02em] leading-[1.14] [text-wrap:balance]">
            Most Proof-of-Concepts Stall at{' '}
            <span className="text-[#71717A]">
              Manual Dockerfiles, Exposed Secrets, and Cloud Guesswork.
            </span>
          </h2>
        </div>

        <div className="mt-12 sm:mt-16 max-w-5xl mx-auto border border-white/15 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/15">
          {WORKFLOW_CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="p-7 sm:p-8 flex flex-col justify-between min-h-[220px]"
              >
                <div className="w-9 h-9 border border-white/15 bg-white/[0.03] flex items-center justify-center mb-10">
                  <Icon className="w-4 h-4 text-[#3B82F6]" />
                </div>

                <div>
                  <h3 className="font-editorial text-xl font-normal text-white mb-2">
                    {item.step}. {item.title}
                  </h3>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
