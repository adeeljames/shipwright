import { useState } from 'react';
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
  description: string;
}> = [
  {
    type: 'AI Agent',
    icon: Bot,
    description:
      'Autonomous workflows, tool-calling graphs, MCP servers, or LLM orchestration pipelines.',
  },
  {
    type: 'ML Model',
    icon: Cpu,
    description:
      'Model inference endpoints, training pipelines, GPU serving, or vector/embedding workers.',
  },
  {
    type: 'Website',
    icon: Globe,
    description:
      'Frontend SPAs, SSR web applications, SaaS portals, or full-stack web APIs.',
  },
];

const CLOUD_PLATFORMS: Array<{
  id: CloudPlatform;
  name: string;
  subtitle: string;
  runtimeHint: string;
}> = [
  {
    id: 'Google Cloud',
    name: 'Google Cloud',
    subtitle: 'Cloud Run · GKE · Artifact Registry · Cloud Build',
    runtimeHint: 'Ideal for serverless containers, Vertex AI & Cloud SQL',
  },
  {
    id: 'Microsoft Azure',
    name: 'Microsoft Azure',
    subtitle: 'Container Apps · AKS · ACR · Azure OpenAI',
    runtimeHint: 'Enterprise VNet isolation, Bicep IaC & Managed Identities',
  },
  {
    id: 'AWS Cloud',
    name: 'AWS Cloud',
    subtitle: 'ECS Fargate · App Runner · EKS · ECR',
    runtimeHint: 'Multi-AZ VPC, IAM OIDC & Bedrock / SageMaker ready',
  },
  {
    id: 'Oracle Cloud',
    name: 'Oracle Cloud',
    subtitle: 'OCI Container Instances · OKE · OCIR',
    runtimeHint: 'High-efficiency Ampere ARM / GPU compute & OCI Vault',
  },
  {
    id: 'Other',
    name: 'Other / Custom',
    subtitle: 'Fly.io · DigitalOcean · Cloudflare · Self-Hosted K8s',
    runtimeHint: 'Specify any custom cloud provider or container host',
  },
];

export function ClassifyProjectStage({
  repository,
  analysis,
  selectedProjectType,
  onChangeProjectType,
  onGenerateForCloud,
  isGenerating,
  generationPhase,
  error,
}: ClassifyProjectStageProps) {
  const [showCustomCloud, setShowCustomCloud] = useState(false);
  const [customCloudName, setCustomCloudName] = useState('');
  const [activeCloudClick, setActiveCloudClick] = useState<string | null>(null);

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10 space-y-8 sm:space-y-10"
    >
      {/* Section 1: AI Repository Detection Report */}
      <section aria-labelledby="detection-heading">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <div>
            <p className="text-xs font-medium text-[#38BDF8] mb-1">
              AI Repository Analysis
            </p>
            <h1
              id="detection-heading"
              className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-[#F1F5F9]"
            >
              {analysis.detectedArchetype}
            </h1>
          </div>
          <div className="text-xs text-[#94A3B8] font-mono tabular-nums">
            {repository.owner}/{repository.repo} · {repository.branch} ·{' '}
            {repository.analyzedFiles.length} files analyzed
          </div>
        </div>

        <div className="bg-[#0F141B] border border-[#212A36] rounded-lg divide-y divide-[#212A36] overflow-hidden">
          <div className="p-4 sm:p-5">
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {analysis.summary}
            </p>
            <p className="mt-2 text-xs text-[#94A3B8]">
              Detection evidence: {analysis.confidenceNote}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#212A36]">
            <div className="p-4">
              <div className="text-xs text-[#64748B] mb-1">
                Language &amp; Runtime
              </div>
              <div className="text-sm font-medium text-[#F1F5F9]">
                {analysis.primaryLanguage}
              </div>
              <div className="text-xs font-mono text-[#94A3B8] mt-0.5 truncate">
                {analysis.runtime}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs text-[#64748B] mb-1">Frameworks</div>
              <div className="text-sm font-medium text-[#F1F5F9] truncate">
                {analysis.frameworks.slice(0, 3).join(', ') ||
                  'Standard Library'}
              </div>
              <div className="text-xs font-mono text-[#94A3B8] mt-0.5">
                {analysis.packageManager}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs text-[#64748B] mb-1">
                Entry Point &amp; Port
              </div>
              <div className="text-sm font-mono font-medium text-[#F1F5F9] truncate">
                {analysis.entryPoints[0] || 'Detected in root'}
              </div>
              <div className="text-xs font-mono text-[#94A3B8] mt-0.5 tabular-nums">
                Port {analysis.exposedPort}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs text-[#64748B] mb-1">
                Detected Env Keys
              </div>
              <div className="text-sm font-mono font-medium text-[#F1F5F9] tabular-nums">
                {analysis.envVarsDetected.length} variables
              </div>
              <div className="text-xs font-mono text-[#94A3B8] mt-0.5 truncate">
                {analysis.envVarsDetected.slice(0, 2).join(', ') ||
                  'None hardcoded'}
              </div>
            </div>
          </div>

          {analysis.pocGaps.length > 0 && (
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B] mb-2.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>POC Gaps Identified for Production Readiness</span>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs text-[#CBD5E1]">
                {analysis.pocGaps.map((gap, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 leading-relaxed"
                  >
                    <span className="text-[#64748B] font-mono tabular-nums shrink-0">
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
          <p className="text-xs font-medium text-[#94A3B8] mb-1">
            Step 02 · Project Classification
          </p>
          <h2
            id="project-type-heading"
            className="text-lg sm:text-xl font-bold text-[#F1F5F9]"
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
              <button
                key={item.type}
                type="button"
                disabled={isGenerating}
                onClick={() => onChangeProjectType(item.type)}
                className={`text-left p-5 rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                  isSelected
                    ? 'bg-[#161D27] border-[#38BDF8]'
                    : 'bg-[#0F141B] border-[#212A36] hover:border-[#334155]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        isSelected ? 'text-[#38BDF8]' : 'text-[#94A3B8]'
                      }`}
                    />
                    <span className="text-base font-semibold text-[#F1F5F9]">
                      {item.type}
                    </span>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  )}
                </div>

                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {item.description}
                </p>

                {isAiRecommended && (
                  <div className="mt-3 text-[11px] font-medium text-[#10B981]">
                    Detected from repository code
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Choose Cloud Platform */}
      <section aria-labelledby="cloud-heading">
        <div className="mb-4">
          <p className="text-xs font-medium text-[#94A3B8] mb-1">
            Step 03 · Target Infrastructure
          </p>
          <h2
            id="cloud-heading"
            className="text-lg sm:text-xl font-bold text-[#F1F5F9]"
          >
            Choose your cloud platform to generate production files &amp;
            architecture
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-4 rounded-md bg-[#DC2626]/10 border border-[#DC2626]/40 text-xs text-[#FCA5A5] leading-relaxed"
          >
            <strong className="font-semibold text-[#F87171]">
              Generation error:{' '}
            </strong>
            {error}
          </div>
        )}

        {isGenerating && (
          <div className="mb-5 p-5 rounded-lg bg-[#161D27] border border-[#38BDF8]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Loader2 className="w-5 h-5 text-[#38BDF8] animate-spin shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#F1F5F9]">
                  Building {selectedProjectType} production bundle for{' '}
                  {activeCloudClick}
                </div>
                <div className="text-xs text-[#94A3B8] mt-0.5">
                  {generationPhase}
                </div>
              </div>
            </div>
            <span className="text-xs font-mono text-[#38BDF8] shrink-0">
              Web Search + Synthesis
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CLOUD_PLATFORMS.map((cloud) => {
            const isTargetActive = activeCloudClick === cloud.id && isGenerating;
            return (
              <button
                key={cloud.id}
                type="button"
                disabled={isGenerating}
                onClick={() => handleCloudCardClick(cloud.id)}
                className={`group text-left p-5 min-h-[124px] rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                  isTargetActive || (cloud.id === 'Other' && showCustomCloud)
                    ? 'bg-[#161D27] border-[#38BDF8]'
                    : 'bg-[#0F141B] border-[#212A36] hover:border-[#38BDF8]/70 hover:bg-[#161D27]/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5">
                    {cloud.id === 'Other' ? (
                      <Terminal className="w-4 h-4 text-[#94A3B8] group-hover:text-[#38BDF8] transition-colors" />
                    ) : (
                      <Cloud className="w-4 h-4 text-[#94A3B8] group-hover:text-[#38BDF8] transition-colors" />
                    )}
                    <span className="text-base font-semibold text-[#F1F5F9]">
                      {cloud.name}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#38BDF8] transition-colors" />
                </div>

                <div className="text-xs font-mono text-[#CBD5E1] mb-1.5">
                  {cloud.subtitle}
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {cloud.runtimeHint}
                </p>
              </button>
            );
          })}
        </div>

        {showCustomCloud && !isGenerating && (
          <form
            onSubmit={handleCustomSubmit}
            className="mt-4 p-5 rounded-lg bg-[#0F141B] border border-[#38BDF8]/50 flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
          >
            <div className="flex-1">
              <label
                htmlFor="custom-cloud-input"
                className="block text-xs font-medium text-[#F1F5F9] mb-1.5"
              >
                Specify Target Cloud or Hosting Platform
              </label>
              <div className="relative">
                <Server className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="custom-cloud-input"
                  type="text"
                  value={customCloudName}
                  onChange={(e) => setCustomCloudName(e.target.value)}
                  placeholder="e.g., DigitalOcean App Platform, Fly.io, Cloudflare, Self-Hosted Kubernetes"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#090C10] border border-[#212A36] rounded-md text-sm text-[#F1F5F9] placeholder-[#475569] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 min-h-[44px] bg-[#38BDF8] text-[#090C10] text-sm font-semibold rounded-md hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Generate Production Package</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </section>
    </motion.div>
  );
}
