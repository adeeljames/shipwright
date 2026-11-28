import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileCode2,
  FolderGit2,
  Layers,
  Search,
} from 'lucide-react';
import type {
  DetectionAnalysis,
  ProductionBundle,
  ProjectType,
  RepoFileContent,
  RepositorySnapshot,
} from '../types/shipwright.ts';

interface WorkflowSidebarProps {
  currentStep: 1 | 2 | 3 | 4;
  repository: RepositorySnapshot | null;
  analysis: DetectionAnalysis | null;
  selectedProjectType: ProjectType | null;
  selectedCloud: string | null;
  bundle: ProductionBundle | null;
  onJumpToStep: (step: 1 | 2 | 3 | 4) => void;
  onInspectOriginalFile: (file: RepoFileContent) => void;
}

export function WorkflowSidebar({
  currentStep,
  repository,
  analysis,
  selectedProjectType,
  selectedCloud,
  bundle,
  onJumpToStep,
  onInspectOriginalFile,
}: WorkflowSidebarProps) {
  const [filesExpanded, setFilesExpanded] = useState(true);
  const [mobileFilesOpen, setMobileFilesOpen] = useState(false);
  const [fileFilter, setFileFilter] = useState('');

  const steps: Array<{
    num: 1 | 2 | 3 | 4;
    shortTitle: string;
    title: string;
    meta: string;
    available: boolean;
    completed: boolean;
  }> = [
    {
      num: 1,
      shortTitle: '01. Repo',
      title: '01. Connect & Scan',
      meta: repository
        ? `${repository.owner}/${repository.repo}`
        : 'GitHub REST API',
      available: true,
      completed: Boolean(repository),
    },
    {
      num: 2,
      shortTitle: '02. Type',
      title: '02. Detect & Classify',
      meta:
        selectedProjectType ??
        (analysis ? analysis.detectedProjectType : 'AI Agent · ML · Web'),
      available: Boolean(repository && analysis),
      completed: Boolean(selectedProjectType),
    },
    {
      num: 3,
      shortTitle: '03. Cloud',
      title: '03. Cloud Platform',
      meta: selectedCloud ?? 'GCP · Azure · AWS · OCI',
      available: Boolean(repository && analysis),
      completed: Boolean(bundle),
    },
    {
      num: 4,
      shortTitle: '04. Output',
      title: '04. Production Output',
      meta: bundle
        ? `${bundle.files.length} files · Diagram`
        : 'Files · Report · Canvas',
      available: Boolean(bundle),
      completed: Boolean(bundle),
    },
  ];

  const filteredFiles = repository
    ? repository.analyzedFiles.filter((f) =>
        f.path.toLowerCase().includes(fileFilter.trim().toLowerCase())
      )
    : [];

  return (
    <>
      {/* Compact Mobile & Tablet Step Strip (< lg) */}
      <div className="lg:hidden border-b border-[#212A36] bg-[#0F141B] px-4 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            {steps.map((step) => {
              const isCurrent = currentStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  disabled={!step.available}
                  onClick={() => onJumpToStep(step.num)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#161D27] text-[#38BDF8] border border-[#38BDF8]/40'
                      : step.available
                        ? 'text-[#CBD5E1] hover:bg-[#161D27]'
                        : 'text-[#475569] cursor-not-allowed'
                  }`}
                >
                  <span>{step.shortTitle}</span>
                  {step.completed && (
                    <Check className="w-3 h-3 text-[#10B981]" />
                  )}
                </button>
              );
            })}
          </div>

          {repository && (
            <button
              type="button"
              onClick={() => setMobileFilesOpen((prev) => !prev)}
              className="px-2.5 py-1.5 rounded bg-[#161D27] border border-[#212A36] text-xs font-mono text-[#CBD5E1] whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span className="tabular-nums">
                {repository.analyzedFiles.length} files
              </span>
            </button>
          )}
        </div>

        {mobileFilesOpen && repository && (
          <div className="mt-3 pt-3 border-t border-[#212A36] max-h-52 overflow-y-auto space-y-1">
            {repository.analyzedFiles.map((file) => (
              <button
                key={file.path}
                type="button"
                onClick={() => {
                  onInspectOriginalFile(file);
                  setMobileFilesOpen(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded text-xs font-mono text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161D27] flex items-center gap-2 truncate"
              >
                <FileCode2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <span className="truncate">{file.path}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Left Workbench Rail (lg+) */}
      <aside className="hidden lg:flex w-[276px] shrink-0 border-r border-[#212A36] bg-[#0F141B] flex-col overflow-hidden">
        <div className="p-5 border-b border-[#212A36]">
          <p className="text-xs font-medium text-[#94A3B8] mb-3">
            Deployment Workflow
          </p>
          <div className="space-y-1.5">
            {steps.map((step) => {
              const isCurrent = currentStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  disabled={!step.available}
                  onClick={() => onJumpToStep(step.num)}
                  className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors flex items-start justify-between gap-2 ${
                    isCurrent
                      ? 'bg-[#161D27] border-[#38BDF8]/50 text-[#F1F5F9]'
                      : step.available
                        ? 'bg-transparent border-transparent hover:bg-[#161D27]/60 text-[#CBD5E1] cursor-pointer'
                        : 'bg-transparent border-transparent text-[#475569] cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium leading-snug truncate">
                      {step.title}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate mt-0.5 font-mono">
                      {step.meta}
                    </div>
                  </div>
                  {step.completed && (
                    <Check
                      className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5"
                      aria-label="Completed"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {repository && (
          <div className="p-5 border-b border-[#212A36] space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#94A3B8]">
              <FolderGit2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Scanned Repository</span>
            </div>
            <div className="text-sm font-semibold text-[#F1F5F9] truncate font-mono">
              {repository.owner}/{repository.repo}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#94A3B8] tabular-nums">
              <span>{repository.branch}</span>
              <span aria-hidden="true">·</span>
              <span>{repository.primaryLanguage || 'Polyglot'}</span>
              <span aria-hidden="true">·</span>
              <span>{repository.analyzedFiles.length} read</span>
            </div>
            {analysis && (
              <div className="pt-1 flex items-center gap-2 text-xs text-[#CBD5E1]">
                <Layers className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                <span className="truncate">{analysis.detectedArchetype}</span>
              </div>
            )}
          </div>
        )}

        {repository ? (
          <div className="flex-1 flex flex-col min-h-0 p-4">
            <button
              type="button"
              onClick={() => setFilesExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] mb-2.5 cursor-pointer shrink-0"
            >
              <span className="tabular-nums">
                POC Files ({repository.analyzedFiles.length}/
                {repository.totalTreeFiles})
              </span>
              {filesExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>

            {filesExpanded && (
              <>
                <div className="relative mb-2 shrink-0">
                  <Search className="w-3 h-3 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={fileFilter}
                    onChange={(e) => setFileFilter(e.target.value)}
                    placeholder="Filter scanned files..."
                    aria-label="Filter scanned POC files"
                    className="w-full pl-7 pr-2.5 py-1.5 bg-[#090C10] border border-[#212A36] rounded text-[11px] font-mono text-[#F1F5F9] placeholder-[#475569] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
                <ul className="flex-1 overflow-y-auto space-y-0.5 pr-1">
                  {filteredFiles.map((file) => (
                    <li key={file.path}>
                      <button
                        type="button"
                        onClick={() => onInspectOriginalFile(file)}
                        className="w-full text-left px-2 py-1.5 rounded text-xs font-mono text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#161D27] transition-colors flex items-center gap-2 truncate cursor-pointer"
                        title={`Inspect ${file.path}`}
                      >
                        <FileCode2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                        <span className="truncate">{file.path}</span>
                      </button>
                    </li>
                  ))}
                  {filteredFiles.length === 0 && (
                    <li className="px-2 py-3 text-xs text-[#64748B]">
                      No matching files
                    </li>
                  )}
                </ul>
              </>
            )}
          </div>
        ) : (
          <div className="p-5 text-xs text-[#64748B] leading-relaxed space-y-3">
            <p>
              Connect any public or private GitHub repository containing your
              proof of concept.
            </p>
            <p>
              Shipwright inspects your source tree via the GitHub REST API,
              detects your runtime, and synthesizes production containers, IaC,
              and cloud diagrams.
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
