import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Cloud,
  Cpu,
  FileCode2,
  Globe,
  Loader2,
  Server,
  Terminal,
} from 'lucide-react';
import type {
  CloudPlatform,
  DetectionAnalysis,
  ProjectType,
  RepoFileContent,
  RepositorySnapshot,
} from '../types/shipwright.ts';

interface ClassifyProjectStageProps {
  repository: RepositorySnapshot;
  analysis: DetectionAnalysis;
  selectedProjectType: ProjectType;
  onChangeProjectType: (type: ProjectType) => void;
  onGenerateForCloud: (cloudPlatform: string) => void;
  onInspectOriginalFile: (file: RepoFileContent) => void;
  isGenerating: boolean;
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
    runtimeHint: 'Serverless containers, Vertex AI & Cloud SQL',
  },
  {
    id: 'Microsoft Azure',
    name: 'Microsoft Azure',
    subtitle: 'Container Apps · AKS · ACR · Azure OpenAI',
    runtimeHint: 'VNet isolation, Bicep IaC & Managed Identities',
  },
  {
    id: 'AWS Cloud',
    name: 'AWS Cloud',
    subtitle: 'ECS Fargate · App Runner · EKS · ECR',
    runtimeHint: 'Multi-AZ VPC, IAM OIDC & Bedrock / SageMaker',
  },
  {
    id: 'Oracle Cloud',
    name: 'Oracle Cloud',
    subtitle: 'OCI Container Instances · OKE · OCIR',
    runtimeHint: 'Ampere ARM / GPU compute & OCI Vault',
  },
  {
    id: 'Other',
    name: 'Other / Custom',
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
  onInspectOriginalFile,
  isGenerating,
  error,
}: ClassifyProjectStageProps) {
  const [showCustomCloud, setShowCustomCloud] = useState(false);
  const [customCloudName, setCustomCloudName] = useState('');
  const [activeCloudClick, setActiveCloudClick] = useState<string | null>(null);
  const [genStepIdx, setGenStepIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showScannedFiles, setShowScannedFiles] = useState(false);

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
                      Synthesizing Production Package
                    </div>
                    <h2 className="font-editorial text-xl sm:text-2xl text-[#0A0A0A] truncate mt-0.5">
                      {selectedProjectType} on {activeCloudClick}
                    </h2>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#71717A] tabular-nums shrink-0 pt-1">
                  {elapsedSec}s
                </span>
              </div>

              <div className="divide-y divide-[#EAEAEA] border border-[#EAEAEA]">
                {GEN_STEPS.map((label, idx) => {
                  const done = idx < genStepIdx;
                  const active = idx === genStepIdx;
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
                        <span className="text-xs sm:text-sm">{label}</span>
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
                  className="h-full bg-[#2563EB] transition-all duration-700"
                  style={{
                    width:
                      genStepIdx === 0
                        ? '36%'
                        : genStepIdx === 1
                          ? '72%'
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
      {/* Section 1: Repository Detection Report */}
      <section
        aria-labelledby="detection-heading"
        className="px-5 sm:px-10 lg:px-14 py-10 sm:py-12 border-b border-[#EAEAEA]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.08em] text-[#2563EB] mb-2">
              <span className="w-2 h-2 bg-[#2563EB] inline-block" />
              <span>AI Repository Detection</span>
            </div>
            <h1
              id="detection-heading"
              className="font-editorial text-2xl sm:text-4xl font-normal tracking-[-0.02em] text-[#0A0A0A]"
            >
              {analysis.detectedArchetype}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#52525B] tabular-nums">
            <span>
              {repository.owner}/{repository.repo} · {repository.branch}
            </span>
            <button
              type="button"
              onClick={() => setShowScannedFiles((prev) => !prev)}
              className="px-3 py-1.5 border border-[#E5E7EB] rounded-[2px] text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>
                {showScannedFiles
                  ? 'Hide Scanned Files'
                  : `Inspect ${repository.analyzedFiles.length} POC Files`}
              </span>
            </button>
          </div>
        </div>

        {showScannedFiles && (
          <div className="mb-6 border border-[#EAEAEA] bg-[#FAFAFA] p-4">
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#71717A] mb-3">
              Scanned POC Files ({repository.analyzedFiles.length} of{' '}
              {repository.totalTreeFiles} total)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {repository.analyzedFiles.map((file) => (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => onInspectOriginalFile(file)}
                  className="text-left px-3 py-2 bg-white border border-[#EAEAEA] hover:border-[#0A0A0A] rounded-[2px] text-xs font-mono text-[#0A0A0A] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="truncate">{file.path}</span>
                  <span className="text-[11px] text-[#71717A] tabular-nums shrink-0">
                    {(file.size / 1024).toFixed(1)}KB
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="border border-[#EAEAEA]">
          <div className="p-5 sm:p-6 border-b border-[#EAEAEA]">
            <p className="text-sm text-[#3F3F46] leading-relaxed max-w-4xl">
              {analysis.summary}
            </p>
            <p className="mt-2 text-xs text-[#71717A]">
              Evidence: {analysis.confidenceNote}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EAEAEA]">
            <div className="p-5">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                Language &amp; Runtime
              </div>
              <div className="text-sm font-semibold text-[#0A0A0A]">
                {analysis.primaryLanguage}
              </div>
              <div className="text-xs font-mono text-[#2563EB] mt-0.5 truncate">
                {analysis.runtime}
              </div>
            </div>

            <div className="p-5">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                Frameworks
              </div>
              <div className="text-sm font-semibold text-[#0A0A0A] truncate">
                {analysis.frameworks.slice(0, 3).join(', ') ||
                  'Standard Library'}
              </div>
              <div className="text-xs font-mono text-[#52525B] mt-0.5">
                {analysis.packageManager}
              </div>
            </div>

            <div className="p-5">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                Entry Point &amp; Port
              </div>
              <div className="text-sm font-mono font-semibold text-[#0A0A0A] truncate">
                {analysis.entryPoints[0] || 'Detected in root'}
              </div>
              <div className="text-xs font-mono text-[#059669] mt-0.5 tabular-nums">
                Port {analysis.exposedPort}
              </div>
            </div>

            <div className="p-5">
              <div className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#71717A] mb-1.5">
                Detected Env Keys
              </div>
              <div className="text-sm font-mono font-semibold text-[#0A0A0A] tabular-nums">
                {analysis.envVarsDetected.length} variables
              </div>
              <div className="text-xs font-mono text-[#52525B] mt-0.5 truncate">
                {analysis.envVarsDetected.slice(0, 2).join(', ') ||
                  'None hardcoded'}
              </div>
            </div>
          </div>

          {analysis.pocGaps.length > 0 && (
            <div className="p-5 sm:p-6 bg-[#FAFAFA] border-t border-[#EAEAEA]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A0A0A] mb-3">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#D97706]" />
                <span>POC Gaps Identified for Production Readiness</span>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-xs text-[#3F3F46]">
                {analysis.pocGaps.map((gap, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 leading-relaxed"
                  >
                    <span className="font-mono font-medium text-[#71717A] tabular-nums shrink-0">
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
      <section
        aria-labelledby="project-type-heading"
        className="px-5 sm:px-10 lg:px-14 py-10 border-b border-[#EAEAEA]"
      >
        <div className="mb-5">
          <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#71717A] mb-1">
            Step 02 · Project Type
          </div>
          <h2
            id="project-type-heading"
            className="font-editorial text-2xl sm:text-3xl font-normal text-[#0A0A0A]"
          >
            Confirm your workload classification
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#EAEAEA] divide-y md:divide-y-0 md:divide-x divide-[#EAEAEA]">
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
                className={`text-left p-6 transition-colors cursor-pointer disabled:opacity-60 ${
                  isSelected
                    ? 'bg-[#0A0A0A] text-white'
                    : 'bg-white text-[#0A0A0A] hover:bg-[#FAFAFA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        isSelected ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                      }`}
                    />
                    <span className="font-editorial text-lg font-medium">
                      {item.type}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[#60A5FA]" />}
                </div>

                <p
                  className={`text-xs leading-relaxed ${
                    isSelected ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                  }`}
                >
                  {item.description}
                </p>

                {isAiRecommended && (
                  <div
                    className={`mt-4 text-[11px] font-mono ${
                      isSelected ? 'text-[#60A5FA]' : 'text-[#2563EB]'
                    }`}
                  >
                    Detected from repository code
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Choose Target Cloud Platform */}
      <section
        aria-labelledby="cloud-heading"
        className="bg-[#050507] text-white px-5 sm:px-10 lg:px-14 py-12 sm:py-16"
      >
        <div className="mb-7">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.1em] text-[#A1A1AA] mb-2">
            <span className="w-2.5 h-1.5 bg-[#2563EB] inline-block" />
            <span>Step 03 · Target Cloud Platform</span>
          </div>
          <h2
            id="cloud-heading"
            className="font-editorial text-2xl sm:text-4xl font-normal text-white"
          >
            Select a cloud platform to generate production files
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 bg-[#2A0E12] border border-[#7F1D1D] text-xs text-[#FCA5A5] leading-relaxed"
          >
            <strong className="font-semibold text-white">
              Generation error:{' '}
            </strong>
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-white/15">
          {CLOUD_PLATFORMS.map((cloud) => {
            const isHighlighted = cloud.id === 'Other' && showCustomCloud;

            return (
              <button
                key={cloud.id}
                type="button"
                disabled={isGenerating}
                onClick={() => handleCloudCardClick(cloud.id)}
                className={`group text-left p-6 border-b border-r border-white/15 transition-colors cursor-pointer disabled:opacity-60 ${
                  isHighlighted
                    ? 'bg-white/[0.08]'
                    : 'bg-transparent hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    {cloud.id === 'Other' ? (
                      <Terminal className="w-4 h-4 text-[#3B82F6]" />
                    ) : (
                      <Cloud className="w-4 h-4 text-[#3B82F6]" />
                    )}
                    <span className="font-editorial text-xl font-normal text-white">
                      {cloud.name}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#71717A] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>

                <div className="text-xs font-mono text-[#60A5FA] mb-1.5">
                  {cloud.subtitle}
                </div>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  {cloud.runtimeHint}
                </p>
              </button>
            );
          })}
        </div>

        {showCustomCloud && !isGenerating && (
          <form
            onSubmit={handleCustomSubmit}
            className="mt-6 p-6 border border-white/20 bg-white/[0.04] flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
          >
            <div className="flex-1">
              <label
                htmlFor="custom-cloud-input"
                className="block text-[11px] font-mono uppercase tracking-[0.08em] text-[#A1A1AA] mb-2"
              >
                Specify Custom Cloud or Hosting Platform
              </label>
              <div className="relative">
                <Server className="w-4 h-4 text-[#3B82F6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="custom-cloud-input"
                  type="text"
                  value={customCloudName}
                  onChange={(e) => setCustomCloudName(e.target.value)}
                  placeholder="e.g., DigitalOcean App Platform, Fly.io, Cloudflare, Self-Hosted Kubernetes"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#0A0A0C] border border-white/20 rounded-[2px] text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-3 bg-[#2563EB] text-white text-[11px] font-mono font-medium uppercase tracking-[0.08em] rounded-[2px] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Generate Bundle</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
