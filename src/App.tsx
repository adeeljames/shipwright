import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { X } from 'lucide-react';
import { ArchitectureCanvasPanel } from './components/ArchitectureCanvasPanel.tsx';
import { ChangeReportPanel } from './components/ChangeReportPanel.tsx';
import { ClassifyProjectStage } from './components/ClassifyProjectStage.tsx';
import { CodeViewerPanel } from './components/CodeViewerPanel.tsx';
import { ConnectRepoStage } from './components/ConnectRepoStage.tsx';
import { TopBar, type WorkbenchSection } from './components/TopBar.tsx';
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
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [repository, setRepository] = useState<RepositorySnapshot | null>(null);
  const [analysis, setAnalysis] = useState<DetectionAnalysis | null>(null);
  const [selectedProjectType, setSelectedProjectType] =
    useState<ProjectType | null>(null);
  const [bundle, setBundle] = useState<ProductionBundle | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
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
    setIsGenerating(true);
    setGenerateError(null);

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
    setBundle(null);
    setScanError(null);
    setGenerateError(null);
    setActiveSection('connect');
    setFocusTrigger((n) => n + 1);
  };

  const handleFocusConnect = () => {
    setActiveSection('connect');
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="min-h-screen cobalt-outer-backdrop lg:px-10 lg:py-6 flex flex-col">
      {/* Centered White Architectural Sheet (exact framing from reference screenshot) */}
      <div className="flex-1 w-full max-w-[1260px] mx-auto bg-white lg:border lg:border-white/60 lg:shadow-2xl flex flex-col min-h-screen lg:min-h-[calc(100vh-3rem)]">
        <TopBar
          activeSection={activeSection}
          hasRepo={Boolean(repository)}
          bundle={bundle}
          onNavigate={setActiveSection}
          onDownloadZip={handleDownloadZip}
          onReset={handleReset}
          onFocusConnect={handleFocusConnect}
          isExportingZip={isExportingZip}
        />

        <main className="flex-1 flex flex-col min-w-0">
          {activeSection === 'connect' && !repository && (
            <ConnectRepoStage
              initialRepoUrl={repoUrlInput}
              isLoading={isScanning}
              error={scanError}
              focusTrigger={focusTrigger}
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
              onInspectOriginalFile={setInspectedOriginalFile}
              isGenerating={isGenerating}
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

      {/* Original POC File Inspector Modal */}
      {inspectedOriginalFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ${inspectedOriginalFile.path}`}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectedOriginalFile(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[85vh] bg-white border border-[#EAEAEA] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#EAEAEA] bg-[#FAFAFA] flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-mono font-semibold text-[#0A0A0A] truncate">
                  {inspectedOriginalFile.path}
                </div>
                <div className="text-[11px] font-mono text-[#71717A] tabular-nums">
                  Original POC file ·{' '}
                  {(inspectedOriginalFile.size / 1024).toFixed(1)} KB
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedOriginalFile(null)}
                aria-label="Close file preview"
                className="p-1.5 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 bg-[#0A0A0C] text-xs font-mono text-zinc-100 leading-6">
              {inspectedOriginalFile.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
