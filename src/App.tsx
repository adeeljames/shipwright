import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { X } from 'lucide-react';
import { ArchitectureCanvasPanel } from './components/ArchitectureCanvasPanel.tsx';
import { ChangeReportPanel } from './components/ChangeReportPanel.tsx';
import { ClassifyProjectStage } from './components/ClassifyProjectStage.tsx';
import { CodeViewerPanel } from './components/CodeViewerPanel.tsx';
import { ConnectRepoStage } from './components/ConnectRepoStage.tsx';
import { TopBar, type WorkbenchSection } from './components/TopBar.tsx';
import { WorkflowSidebar } from './components/WorkflowSidebar.tsx';
import type {
  DetectionAnalysis,
  ProductionBundle,
  ProjectType,
  RepoFileContent,
  RepositorySnapshot,
} from './types/shipwright.ts';

function buildMarkdownReport(
  repo: RepositorySnapshot,
  bundle: ProductionBundle
): string {
  const { report } = bundle;
  const lines: string[] = [
    `# Shipwright Production Report — ${repo.owner}/${repo.repo}`,
    '',
    `- **Project Type**: ${bundle.projectType}`,
    `- **Target Cloud**: ${bundle.cloudPlatform}`,
    `- **Branch**: ${repo.branch}`,
    '',
    '## Executive Summary',
    report.executiveSummary,
    '',
    '## Architectural Shifts',
    ...report.architecturalShifts.map(
      (s) =>
        `- **${s.area}**: ${s.beforePoc} -> ${s.afterProduction} (${s.rationale})`
    ),
    '',
    '## Files Created & Modified',
    ...report.fileChanges.map(
      (f) => `- \`${f.path}\` (${f.changeType}): ${f.summary}`
    ),
    '',
    '## Security Hardening',
    ...report.securityHardening.map((item) => `- ${item}`),
    '',
    '## Deployment Runbook',
    ...report.deploySteps.flatMap((step) => [
      `### ${step.step}. ${step.title}`,
      '```bash',
      step.command,
      '```',
      step.notes,
      '',
    ]),
  ];
  return lines.join('\n');
}

export default function App() {
  const [activeSection, setActiveSection] =
    useState<WorkbenchSection>('connect');
  const [repoUrlInput, setRepoUrlInput] = useState('');
  const [repository, setRepository] = useState<RepositorySnapshot | null>(null);
  const [analysis, setAnalysis] = useState<DetectionAnalysis | null>(null);
  const [selectedProjectType, setSelectedProjectType] =
    useState<ProjectType | null>(null);
  const [selectedCloud, setSelectedCloud] = useState<string | null>(null);
  const [bundle, setBundle] = useState<ProductionBundle | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationPhase, setGenerationPhase] = useState('');
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [isExportingZip, setIsExportingZip] = useState(false);
  const [inspectedOriginalFile, setInspectedOriginalFile] =
    useState<RepoFileContent | null>(null);

  useEffect(() => {
    if (!inspectedOriginalFile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedOriginalFile(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectedOriginalFile]);

  const currentStep: 1 | 2 | 3 | 4 = bundle
    ? activeSection === 'connect'
      ? 3
      : 4
    : repository && analysis
      ? 3
      : 1;

  const handleAnalyzeRepo = async (params: {
    repoUrl: string;
    branch: string;
    token: string;
  }) => {
    setRepoUrlInput(params.repoUrl);
    setIsScanning(true);
    setScanError(null);
    setGenerateError(null);

    try {
      const response = await fetch('/api/github/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Repository analysis failed.');
      }
      setRepository(data.repository);
      setAnalysis(data.analysis);
      setSelectedProjectType(data.analysis.detectedProjectType);
      setSelectedCloud(null);
      setBundle(null);
      setActiveSection('connect');
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Unable to scan GitHub repository.'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleGenerateForCloud = async (cloudPlatform: string) => {
    if (!repository || !analysis || !selectedProjectType) return;
    setSelectedCloud(cloudPlatform);
    setIsGenerating(true);
    setGenerateError(null);
    setGenerationPhase(
      `Searching web best practices for ${selectedProjectType} on ${cloudPlatform}...`
    );

    const phaseTimer = setTimeout(() => {
      setGenerationPhase(
        'Synthesizing Dockerfiles, cloud manifests, change report & architecture graph...'
      );
    }, 2800);

    try {
      const response = await fetch('/api/production/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repository,
          analysis,
          projectType: selectedProjectType,
          cloudPlatform,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Production synthesis failed.');
      }
      setBundle(data as ProductionBundle);
      setActiveSection('files');
    } catch (err) {
      setGenerateError(
        err instanceof Error
          ? err.message
          : 'Failed to generate production configuration.'
      );
    } finally {
      clearTimeout(phaseTimer);
      setIsGenerating(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!bundle || !repository) return;
    setIsExportingZip(true);
    try {
      const zip = new JSZip();
      for (const file of bundle.files) {
        const cleanPath = file.path.replace(/^\/+/, '');
        zip.file(cleanPath, file.content);
      }
      zip.file(
        'SHIPWRIGHT_REPORT.md',
        buildMarkdownReport(repository, bundle)
      );
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${repository.repo}-${bundle.cloudPlatform
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-prod.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleReset = () => {
    setRepository(null);
    setAnalysis(null);
    setSelectedProjectType(null);
    setSelectedCloud(null);
    setBundle(null);
    setScanError(null);
    setGenerateError(null);
    setActiveSection('connect');
  };

  const handleJumpToStep = (step: 1 | 2 | 3 | 4) => {
    if (step === 1) {
      handleReset();
      return;
    }
    if ((step === 2 || step === 3) && repository && analysis) {
      setActiveSection('connect');
      return;
    }
    if (step === 4 && bundle) {
      setActiveSection('files');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F4F7FC] text-[#0F172A] overflow-x-hidden">
      {/* Bright Colorful Pastel Prism Ambient Orbs */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      >
        <div className="aurora-orb absolute -top-40 -left-24 w-[520px] h-[520px] rounded-full bg-sky-200/65 blur-[110px]" />
        <div className="aurora-orb-delayed absolute top-[8%] -right-28 w-[500px] h-[500px] rounded-full bg-violet-200/60 blur-[110px]" />
        <div className="aurora-orb absolute -bottom-44 left-[28%] w-[520px] h-[520px] rounded-full bg-teal-200/50 blur-[120px]" />
        <div className="aurora-orb-delayed absolute bottom-[12%] right-[16%] w-[380px] h-[380px] rounded-full bg-rose-200/45 blur-[110px]" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <TopBar
          activeSection={activeSection}
          hasRepo={Boolean(repository)}
          bundle={bundle}
          onNavigate={setActiveSection}
          onDownloadZip={handleDownloadZip}
          onReset={handleReset}
          isExportingZip={isExportingZip}
        />

        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <WorkflowSidebar
            currentStep={currentStep}
            repository={repository}
            analysis={analysis}
            selectedProjectType={selectedProjectType}
            selectedCloud={selectedCloud}
            bundle={bundle}
            onJumpToStep={handleJumpToStep}
            onInspectOriginalFile={setInspectedOriginalFile}
          />

          <main className="flex-1 min-w-0 overflow-y-auto flex flex-col">
            {activeSection === 'connect' && !repository && (
              <ConnectRepoStage
                initialRepoUrl={repoUrlInput}
                isLoading={isScanning}
                error={scanError}
                onAnalyze={handleAnalyzeRepo}
              />
            )}

            {activeSection === 'connect' && repository && analysis && (
              <ClassifyProjectStage
                repository={repository}
                analysis={analysis}
                selectedProjectType={
                  selectedProjectType ?? analysis.detectedProjectType
                }
                onChangeProjectType={setSelectedProjectType}
                onGenerateForCloud={handleGenerateForCloud}
                isGenerating={isGenerating}
                generationPhase={generationPhase}
                error={generateError}
              />
            )}

            {activeSection === 'files' && bundle && repository && (
              <CodeViewerPanel
                bundle={bundle}
                originalFiles={repository.analyzedFiles}
                onDownloadZip={handleDownloadZip}
                isExportingZip={isExportingZip}
              />
            )}

            {activeSection === 'report' && bundle && (
              <ChangeReportPanel bundle={bundle} />
            )}

            {activeSection === 'architecture' && bundle && (
              <ArchitectureCanvasPanel bundle={bundle} />
            )}
          </main>
        </div>
      </div>

      {/* Original POC File Inspector Frosted Modal */}
      {inspectedOriginalFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ${inspectedOriginalFile.path}`}
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setInspectedOriginalFile(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[85vh] glass-panel rounded-3xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200/80 bg-white/80 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-mono font-semibold text-slate-900 truncate">
                  {inspectedOriginalFile.path}
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Original POC file ·{' '}
                  {(inspectedOriginalFile.size / 1024).toFixed(1)} KB
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedOriginalFile(null)}
                aria-label="Close file preview"
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 bg-[#0F172A] text-xs font-mono text-slate-100 leading-6">
              {inspectedOriginalFile.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
