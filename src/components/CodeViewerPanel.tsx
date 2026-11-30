import { useState, type ReactNode } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FilePenLine,
  FilePlus2,
  Search,
  WrapText,
} from 'lucide-react';
import type {
  GeneratedFile,
  ProductionBundle,
  RepoFileContent,
} from '../types/shipwright.ts';

interface CodeViewerPanelProps {
  bundle: ProductionBundle;
  originalFiles: RepoFileContent[];
  onDownloadZip: () => void;
  isExportingZip: boolean;
}

const DOCKER_KEYWORDS = new Set([
  'FROM',
  'AS',
  'WORKDIR',
  'COPY',
  'RUN',
  'ENV',
  'EXPOSE',
  'USER',
  'HEALTHCHECK',
  'CMD',
  'ENTRYPOINT',
  'ARG',
  'LABEL',
]);

const CODE_KEYWORDS = new Set([
  'import',
  'from',
  'export',
  'default',
  'const',
  'let',
  'function',
  'async',
  'await',
  'return',
  'def',
  'class',
  'if',
  'else',
  'try',
  'except',
  'catch',
  'for',
  'in',
  'true',
  'false',
  'null',
  'None',
  'True',
  'False',
]);

function renderSyntaxLine(line: string, filePath: string): ReactNode {
  const trimmed = line.trimStart();
  if (!trimmed) return ' ';

  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/*')
  ) {
    return <span className="text-zinc-500 italic">{line}</span>;
  }

  const lowerPath = filePath.toLowerCase();

  if (lowerPath.includes('dockerfile')) {
    const match = line.match(/^(\s*)([A-Z]+)(\s+)(.*)$/);
    if (match && DOCKER_KEYWORDS.has(match[2])) {
      return (
        <>
          {match[1]}
          <span className="text-blue-400 font-semibold">{match[2]}</span>
          {match[3]}
          <span className="text-zinc-200">{match[4]}</span>
        </>
      );
    }
  }

  if (
    lowerPath.endsWith('.yml') ||
    lowerPath.endsWith('.yaml') ||
    lowerPath.includes('.env')
  ) {
    const yamlMatch = line.match(/^(\s*-?\s*)([A-Za-z0-9_.-]+)(\s*[:=])(.*)$/);
    if (yamlMatch) {
      return (
        <>
          {yamlMatch[1]}
          <span className="text-blue-400">{yamlMatch[2]}</span>
          <span className="text-zinc-500">{yamlMatch[3]}</span>
          <span className="text-zinc-200">{yamlMatch[4]}</span>
        </>
      );
    }
  }

  const tokenRegex =
    /("(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = tokenRegex.exec(line)) !== null) {
    if (m.index > lastIndex) {
      parts.push(line.slice(lastIndex, m.index));
    }
    const token = m[0];
    if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(
        <span key={m.index} className="text-emerald-400">
          {token}
        </span>
      );
    } else if (CODE_KEYWORDS.has(token)) {
      parts.push(
        <span key={m.index} className="text-sky-400">
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

export function CodeViewerPanel({
  bundle,
  originalFiles,
  onDownloadZip,
  isExportingZip,
}: CodeViewerPanelProps) {
  const [sourceMode, setSourceMode] = useState<'generated' | 'original'>(
    'generated'
  );
  const [selectedGeneratedPath, setSelectedGeneratedPath] = useState<string>(
    bundle.files[0]?.path ?? ''
  );
  const [selectedOriginalPath, setSelectedOriginalPath] = useState<string>(
    originalFiles[0]?.path ?? ''
  );
  const [fileQuery, setFileQuery] = useState('');
  const [wrapLines, setWrapLines] = useState(false);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeGenerated: GeneratedFile | undefined =
    bundle.files.find((f) => f.path === selectedGeneratedPath) ??
    bundle.files[0];

  const activeOriginal: RepoFileContent | undefined =
    originalFiles.find((f) => f.path === selectedOriginalPath) ??
    originalFiles[0];

  const displayPath =
    sourceMode === 'generated'
      ? activeGenerated?.path ?? ''
      : activeOriginal?.path ?? '';
  const displayContent =
    sourceMode === 'generated'
      ? activeGenerated?.content ?? ''
      : activeOriginal?.content ?? '';

  const filteredGenerated = bundle.files.filter((f) =>
    f.path.toLowerCase().includes(fileQuery.trim().toLowerCase())
  );
  const filteredOriginal = originalFiles.filter((f) =>
    f.path.toLowerCase().includes(fileQuery.trim().toLowerCase())
  );

  const lines = displayContent.split('\n');

  const handleCopy = async () => {
    if (!displayContent) return;
    await navigator.clipboard.writeText(displayContent);
    setCopiedPath(displayPath);
    setTimeout(() => setCopiedPath(null), 1800);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-white">
      {/* Header Toolbar */}
      <div className="px-5 sm:px-8 py-5 border-b border-[#EAEAEA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-xl sm:text-2xl font-normal text-[#0A0A0A]">
            Production Artifacts — {bundle.cloudPlatform}
          </h2>
          <div className="text-xs text-[#52525B] mt-1 tabular-nums">
            {bundle.projectType} · {bundle.files.length} production files
            generated · Ready for container build &amp; deploy
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center border border-[#EAEAEA] bg-[#FAFAFA] p-0.5 rounded-[2px]">
            <button
              type="button"
              onClick={() => setSourceMode('generated')}
              className={`px-3 py-1.5 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'generated'
                  ? 'bg-[#0A0A0A] text-white'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              Generated ({bundle.files.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('original')}
              className={`px-3 py-1.5 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'original'
                  ? 'bg-[#0A0A0A] text-white'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              Original POC ({originalFiles.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExportingZip}
            className="px-4 py-2 bg-[#2563EB] text-white text-[11px] font-mono uppercase tracking-[0.08em] rounded-[2px] hover:bg-[#1D4ED8] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {isExportingZip ? 'Creating ZIP...' : 'Download ZIP Bundle'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile File Switcher (< lg) */}
      <div className="lg:hidden px-5 py-3 border-b border-[#EAEAEA] bg-[#FAFAFA]">
        <label htmlFor="mobile-file-select" className="sr-only">
          Select file to inspect
        </label>
        <select
          id="mobile-file-select"
          value={displayPath}
          onChange={(e) => {
            if (sourceMode === 'generated') {
              setSelectedGeneratedPath(e.target.value);
            } else {
              setSelectedOriginalPath(e.target.value);
            }
          }}
          className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-[2px] text-xs font-mono text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A]"
        >
          {sourceMode === 'generated'
            ? bundle.files.map((f) => (
                <option key={f.path} value={f.path}>
                  {f.path} ({f.action === 'created' ? 'New' : 'Updated'})
                </option>
              ))
            : originalFiles.map((f) => (
                <option key={f.path} value={f.path}>
                  {f.path}
                </option>
              ))}
        </select>
      </div>

      {/* Split Explorer + Code Pane */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Desktop File Explorer */}
        <div className="hidden lg:flex lg:col-span-4 xl:col-span-3 border-r border-[#EAEAEA] bg-[#FAFAFA] flex-col min-h-0">
          <div className="p-3 border-b border-[#EAEAEA]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
                placeholder="Filter files..."
                aria-label="Filter files"
                className="w-full pl-8 pr-3 py-2 bg-white border border-[#E5E7EB] rounded-[2px] text-xs font-mono text-[#0A0A0A] placeholder-[#A1A1AA] focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EAEAEA]">
            {sourceMode === 'generated'
              ? filteredGenerated.map((file) => {
                  const isActive = file.path === activeGenerated?.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedGeneratedPath(file.path)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0A0A0A]'
                          : 'bg-transparent hover:bg-white/70 text-[#52525B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {file.action === 'created' ? (
                            <FilePlus2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                          ) : (
                            <FilePenLine className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                          )}
                          <span
                            className={`text-xs font-mono truncate ${
                              isActive ? 'font-semibold text-[#0A0A0A]' : ''
                            }`}
                          >
                            {file.path}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-mono shrink-0 ${
                            file.action === 'created'
                              ? 'text-[#059669]'
                              : 'text-[#D97706]'
                          }`}
                        >
                          {file.action === 'created' ? 'New' : 'Updated'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#71717A] mt-1 line-clamp-2 leading-snug">
                        {file.purpose}
                      </p>
                    </button>
                  );
                })
              : filteredOriginal.map((file) => {
                  const isActive = file.path === activeOriginal?.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedOriginalPath(file.path)}
                      className={`w-full text-left px-4 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-white text-[#0A0A0A] font-medium'
                          : 'bg-transparent hover:bg-white/70 text-[#52525B]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode2 className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
                        <span className="text-xs font-mono truncate">
                          {file.path}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#71717A] tabular-nums shrink-0">
                        {(file.size / 1024).toFixed(1)}KB
                      </span>
                    </button>
                  );
                })}
          </div>
        </div>

        {/* High-Contrast Dark Architectural Code View */}
        <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0 min-h-[500px] bg-[#0A0A0C]">
          <div className="px-5 py-3 border-b border-white/10 bg-[#111114] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-mono font-medium text-white truncate">
                {displayPath}
              </div>
              {sourceMode === 'generated' && activeGenerated && (
                <div className="text-[11px] text-[#A1A1AA] truncate mt-0.5">
                  {activeGenerated.purpose}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setWrapLines((prev) => !prev)}
                className={`px-3 py-1.5 text-[11px] font-mono border rounded-[2px] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  wrapLines
                    ? 'bg-[#2563EB] border-[#2563EB] text-white'
                    : 'bg-transparent border-white/20 text-[#D4D4D8] hover:text-white'
                }`}
              >
                <WrapText className="w-3.5 h-3.5" />
                <span>Wrap</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 text-[11px] font-mono bg-white text-[#0A0A0A] rounded-[2px] hover:bg-[#E4E4E7] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copiedPath === displayPath ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy File</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4 font-mono text-[12px] sm:text-[13px] leading-6">
            <table className="w-full border-collapse">
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.03]">
                    <td className="select-none pr-4 text-right text-zinc-600 tabular-nums w-10 align-top">
                      {idx + 1}
                    </td>
                    <td
                      className={`text-zinc-100 font-mono ${
                        wrapLines
                          ? 'whitespace-pre-wrap break-all'
                          : 'whitespace-pre'
                      }`}
                    >
                      {renderSyntaxLine(line, displayPath)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
