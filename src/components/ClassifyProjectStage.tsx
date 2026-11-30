import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Cloud,
  Cpu,
  Globe,
  Loader2,
  Server,
  Terminal,
} from 'lucide-react';
import type {
  CloudPlatform,
  DetectionAnalysis,
  ProjectType,
  RepositorySnapshot,
} from '../types/shipwright.ts';

interface ClassifyProjectStageProps {
  repository: RepositorySnapshot;
  analysis: DetectionAnalysis;
  selectedProjectType: ProjectType;
  onChangeProjectType: (type: ProjectType) => void;
  onGenerateForCloud: (cloudPlatform: string) => void;
  isGenerating: boolean;
  generationPhase: string;
  error: string | null;
}

const PROJECT_TYPES: Array<{
  type: ProjectType;
  icon: typeof Bot;
  accent: string;
  softBg: string;
  description: string;
}> = [
  {
    type: 'AI Agent',
    icon: Bot,
    accent: '#7C3AED',
    softBg: 'rgba(237, 233, 254, 0.78)',
    description:
      'Autonomous workflows, tool-calling graphs, MCP servers, or LLM orchestration pipelines.',
  },
  {
    type: 'ML Model',
    icon: Cpu,
    accent: '#0284C7',
    softBg: 'rgba(224, 242, 254, 0.78)',
    description:
      'Model inference endpoints, training pipelines, GPU serving, or vector/embedding workers.',
  },
  {
    type: 'Website',
    icon: Globe,
    accent: '#DB2777',
    softBg: 'rgba(252, 231, 243, 0.78)',
    description:
      'Frontend SPAs, SSR web applications, SaaS portals, or full-stack web APIs.',
  },
];

const CLOUD_PLATFORMS: Array<{
  id: CloudPlatform;
  name: string;
  accent: string;
  softBg: string;
  subtitle: string;
  runtimeHint: string;
}> = [
  {
    id: 'Google Cloud',
    name: 'Google Cloud',
    accent: '#0284C7',
    softBg: 'rgba(224, 242, 254, 0.72)',
    subtitle: 'Cloud Run · GKE · Artifact Registry · Cloud Build',
    runtimeHint: 'Ideal for serverless containers, Vertex AI & Cloud SQL',
  },
  {
    id: 'Microsoft Azure',
    name: 'Microsoft Azure',
    accent: '#2563EB',
    softBg: 'rgba(219, 234, 254, 0.72)',
    subtitle: 'Container Apps · AKS · ACR · Azure OpenAI',
    runtimeHint: 'Enterprise VNet isolation, Bicep IaC & Managed Identities',
  },
  {
    id: 'AWS Cloud',
    name: 'AWS Cloud',
    accent: '#D97706',
    softBg: 'rgba(254, 243, 199, 0.72)',
    subtitle: 'ECS Fargate · App Runner · EKS · ECR',
    runtimeHint: 'Multi-AZ VPC, IAM OIDC & Bedrock / SageMaker ready',
  },
  {
    id: 'Oracle Cloud',
    name: 'Oracle Cloud',
    accent: '#E11D48',
    softBg: 'rgba(255, 228, 230, 0.72)',
    subtitle: 'OCI Container Instances · OKE · OCIR',
    runtimeHint: 'High-efficiency Ampere ARM / GPU compute & OCI Vault',
  },
  {
    id: 'Other',
    name: 'Other / Custom',
    accent: '#7C3AED',
    softBg: 'rgba(237, 233, 254, 0.72)',
    subtitle: 'Fly.io · DigitalOcean · Cloudflare · Self-Hosted K8s',
    runtimeHint: 'Specify any custom cloud provider or container host',
  },
];

const GEN_STEPS = [
  'Searching web best practices for your stack & cloud provider',
  'Generating multi-stage Dockerfiles, CI/CD & cloud manifests',
  'Compiling change report & laying out zero-overlap architecture',
];

export function ClassifyProjectStage({
  repository,
  analysis,
  selectedProjectType,
  onChangeProjectType,
  onGenerateForCloud,
  isGenerating,
  error,
}: ClassifyProjectStageProps) {
  const [showCustomCloud, setShowCustomCloud] = useState(false);
  const [customCloudName, setCustomCloudName] = useState('');
  const [activeCloudClick, setActiveCloudClick] = useState<string | null>(null);
  const [genStepIdx, setGenStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!isGenerating) {
      setGenStepIdx(0);
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    const t1 = setTimeout(() => setGenStepIdx(1), 2200);
    const t2 = setTimeout(() => setGenStepIdx(2), 5500);
    return () => {
      clearInterval(timer);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isGenerating]);

  const handleCloudCardClick = (platform: CloudPlatform) => {
    if (isGenerating) return;
    if (platform === 'Other') {
      setShowCustomCloud(true);
      return;
    }
    setShowCustomCloud(false);
    setActiveCloudClick(platform);
    onGenerateForCloud(platform);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;
    const target =
      customCloudName.trim() || 'Generic Kubernetes / Docker Host';
    setActiveCloudClick(target);
    onGenerateForCloud(target);
  };

  if (isGenerating) {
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
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-violet-500/20 shrink-0">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-violet-700">
                  Synthesizing Production Package
                </div>
                <h2 className="text-lg font-bold text-slate-900 truncate">
                  {selectedProjectType} on {activeCloudClick}
                </h2>
              </div>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
              {elapsedSec}s
            </span>
          </div>

          <div className="space-y-2.5">
            {GEN_STEPS.map((label, idx) => {
              const done = idx < genStepIdx;
              const active = idx === genStepIdx;
              return (
                <div
                  key={label}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                    active
                      ? 'bg-violet-50/85 border-violet-200 text-slate-900'
                      : done
                        ? 'bg-emerald-50/80 border-emerald-200 text-slate-700'
                        : 'bg-white/55 border-slate-200/70 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-mono font-semibold tabular-nums shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="text-xs sm:text-sm font-medium">
                      {label}
                    </span>
                  </div>
                  {done ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : active ? (
                    <Loader2 className="w-4 h-4 text-violet-600 animate-spin shrink-0" />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-[#0EA5E9]"
              initial={{ width: '16%' }}
              animate={{
                width:
                  genStepIdx === 0 ? '36%' : genStepIdx === 1 ? '72%' : '92%',
              }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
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
      className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 lg:py-10 space-y-8 sm:space-y-10"
    >
      {/* Section 1: AI Repository Detection Report */}
      <section aria-labelledby="detection-heading">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <div>
            <p className="text-xs font-semibold text-blue-600 mb-1">
              AI Repository Analysis
            </p>
            <h1
              id="detection-heading"
              className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900"
            >
              {analysis.detectedArchetype}
            </h1>
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {repository.owner}/{repository.repo} · {repository.branch} ·{' '}
            {repository.analyzedFiles.length} files analyzed
          </div>
        </div>

        <div className="glass-panel rounded-3xl divide-y divide-slate-200/75 overflow-hidden">
          <div className="p-5 sm:p-6">
            <p className="text-sm text-slate-700 leading-relaxed">
              {analysis.summary}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Detection evidence: {analysis.confidenceNote}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/75">
            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500 mb-1">
                Language &amp; Runtime
              </div>
              <div className="text-sm font-bold text-slate-900">
                {analysis.primaryLanguage}
              </div>
              <div className="text-xs font-mono text-blue-600 mt-0.5 truncate">
                {analysis.runtime}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500 mb-1">Frameworks</div>
              <div className="text-sm font-bold text-slate-900 truncate">
                {analysis.frameworks.slice(0, 3).join(', ') ||
                  'Standard Library'}
              </div>
              <div className="text-xs font-mono text-violet-600 mt-0.5">
                {analysis.packageManager}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500 mb-1">
                Entry Point &amp; Port
              </div>
              <div className="text-sm font-mono font-bold text-slate-900 truncate">
                {analysis.entryPoints[0] || 'Detected in root'}
              </div>
              <div className="text-xs font-mono text-emerald-600 mt-0.5 tabular-nums">
                Port {analysis.exposedPort}
              </div>
            </div>

            <div className="p-4 sm:p-5">
              <div className="text-xs text-slate-500 mb-1">
                Detected Env Keys
              </div>
              <div className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                {analysis.envVarsDetected.length} variables
              </div>
              <div className="text-xs font-mono text-rose-600 mt-0.5 truncate">
                {analysis.envVarsDetected.slice(0, 2).join(', ') ||
                  'None hardcoded'}
              </div>
            </div>
          </div>

          {analysis.pocGaps.length > 0 && (
            <div className="p-5 sm:p-6 bg-amber-50/60">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 mb-2.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                <span>POC Gaps Identified for Production Readiness</span>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-700">
                {analysis.pocGaps.map((gap, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 leading-relaxed"
                  >
                    <span className="text-amber-700 font-mono font-semibold tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{gap}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Specify / Confirm Project Type */}
      <section aria-labelledby="project-type-heading">
        <div className="mb-4">
          <p className="text-xs font-semibold text-violet-600 mb-1">
            Step 02 · Project Classification
          </p>
          <h2
            id="project-type-heading"
            className="text-lg sm:text-xl font-bold text-slate-900"
          >
            Confirm your project type
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PROJECT_TYPES.map((item) => {
            const Icon = item.icon;
            const isSelected = selectedProjectType === item.type;
            const isAiRecommended = analysis.detectedProjectType === item.type;

            return (
              <motion.button
                key={item.type}
                type="button"
                disabled={isGenerating}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.14 }}
                onClick={() => onChangeProjectType(item.type)}
                style={
                  isSelected
                    ? {
                        backgroundColor: item.softBg,
                        borderColor: item.accent,
                        boxShadow: `0 14px 30px -14px ${item.accent}40`,
                      }
                    : undefined
                }
                className={`text-left p-5 rounded-3xl border transition-all cursor-pointer disabled:opacity-60 glass-card ${
                  isSelected
                    ? ''
                    : 'hover:bg-white/90 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className="w-4 h-4"
                      style={{ color: item.accent }}
                    />
                    <span className="text-base font-bold text-slate-900">
                      {item.type}
                    </span>
                  </div>
                  {isSelected && (
                    <Check
                      className="w-4 h-4 shrink-0"
                      style={{ color: item.accent }}
                    />
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.description}
                </p>

                {isAiRecommended && (
                  <div className="mt-3 text-[11px] font-semibold text-emerald-700">
                    Detected from repository code
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Choose Cloud Platform */}
      <section aria-labelledby="cloud-heading">
        <div className="mb-4">
          <p className="text-xs font-semibold text-rose-600 mb-1">
            Step 03 · Target Infrastructure
          </p>
          <h2
            id="cloud-heading"
            className="text-lg sm:text-xl font-bold text-slate-900"
          >
            Choose your cloud platform to generate production files &amp;
            architecture
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed"
          >
            <strong className="font-semibold text-rose-900">
              Generation error:{' '}
            </strong>
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CLOUD_PLATFORMS.map((cloud) => {
            const isHighlighted = cloud.id === 'Other' && showCustomCloud;

            return (
              <motion.button
                key={cloud.id}
                type="button"
                disabled={isGenerating}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.14 }}
                onClick={() => handleCloudCardClick(cloud.id)}
                style={{
                  backgroundColor: cloud.softBg,
                  borderColor: isHighlighted
                    ? cloud.accent
                    : 'rgba(255, 255, 255, 0.92)',
                }}
                className="group text-left p-5 min-h-[132px] rounded-3xl border shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-60 backdrop-blur-md"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    {cloud.id === 'Other' ? (
                      <Terminal
                        className="w-4 h-4"
                        style={{ color: cloud.accent }}
                      />
                    ) : (
                      <Cloud
                        className="w-4 h-4"
                        style={{ color: cloud.accent }}
                      />
                    )}
                    <span className="text-base font-bold text-slate-900">
                      {cloud.name}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
                </div>

                <div className="text-xs font-mono font-medium text-slate-800 mb-1.5">
                  {cloud.subtitle}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {cloud.runtimeHint}
                </p>
              </motion.button>
            );
          })}
        </div>

        {showCustomCloud && !isGenerating && (
          <motion.form
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleCustomSubmit}
            className="mt-4 p-5 rounded-3xl glass-panel border-violet-300 flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
          >
            <div className="flex-1">
              <label
                htmlFor="custom-cloud-input"
                className="block text-xs font-semibold text-slate-800 mb-1.5"
              >
                Specify Target Cloud or Hosting Platform
              </label>
              <div className="relative">
                <Server className="w-4 h-4 text-violet-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="custom-cloud-input"
                  type="text"
                  value={customCloudName}
                  onChange={(e) => setCustomCloudName(e.target.value)}
                  placeholder="e.g., DigitalOcean App Platform, Fly.io, Cloudflare, Self-Hosted Kubernetes"
                  className="w-full pl-9 pr-3 py-2.5 bg-white/90 border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[44px] bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white text-sm font-semibold rounded-2xl hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-violet-500/20"
            >
              <span>Generate Production Package</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.form>
        )}
      </section>
    </motion.div>
  );
}
