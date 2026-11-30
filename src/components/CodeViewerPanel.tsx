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
    return <span className="text-slate-500 italic">{line}</span>;
  }

  const lowerPath = filePath.toLowerCase();

  if (lowerPath.includes('dockerfile')) {
    const match = line.match(/^(\s*)([A-Z]+)(\s+)(.*)$/);
    if (match && DOCKER_KEYWORDS.has(match[2])) {
      return (
        <>
          {match[1]}
          <span className="text-sky-400 font-semibold">{match[2]}</span>
          {match[3]}
          <span className="text-slate-200">{match[4]}</span>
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
          <span className="text-sky-400">{yamlMatch[2]}</span>
          <span className="text-slate-500">{yamlMatch[3]}</span>
          <span className="text-slate-200">{yamlMatch[4]}</span>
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
        <span key={m.index} className="text-violet-400">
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
    <div className="flex flex-col flex-1 min-h-0">
      {/* Panel Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200/80 bg-white/70 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Production Artifacts — {bundle.cloudPlatform}
          </h2>
          <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {bundle.projectType} · {bundle.files.length} production files
            generated · Ready for container build &amp; deploy
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100/80 border border-slate-200 rounded-2xl">
            <button
              type="button"
              onClick={() => setSourceMode('generated')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'generated'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Generated ({bundle.files.length})
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('original')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                sourceMode === 'original'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Original POC ({originalFiles.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isExportingZip}
            className="px-4 py-2 min-h-[38px] bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white text-xs font-semibold rounded-2xl hover:brightness-105 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-md shadow-blue-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {isExportingZip ? 'Creating ZIP...' : 'Download ZIP Bundle'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile File Switcher (< lg) */}
      <div className="lg:hidden px-4 py-2.5 border-b border-slate-200/80 bg-white/70">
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
          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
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
        {/* Desktop Frosted File Tree */}
        <div className="hidden lg:flex lg:col-span-4 xl:col-span-3 border-r border-slate-200/80 bg-white/55 backdrop-blur-xl flex-col min-h-0">
          <div className="p-3 border-b border-slate-200/75">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
                placeholder="Filter files..."
                aria-label="Filter files"
                className="w-full pl-8 pr-3 py-2 bg-white/85 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {sourceMode === 'generated'
              ? filteredGenerated.map((file) => {
                  const isActive = file.path === activeGenerated?.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedGeneratedPath(file.path)}
                      className={`w-full text-left px-3 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-50/90 border-blue-200 text-slate-900 shadow-xs'
                          : 'bg-transparent border-transparent hover:bg-white/75 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {file.action === 'created' ? (
                            <FilePlus2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <FilePenLine className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          )}
                          <span className="text-xs font-mono font-medium truncate">
                            {file.path}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            file.action === 'created'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {file.action === 'created' ? 'New' : 'Updated'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug">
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
                      className={`w-full text-left px-3 py-2 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? 'bg-blue-50/90 border-blue-200 text-slate-900'
                          : 'bg-transparent border-transparent hover:bg-white/75 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-xs font-mono truncate">
                          {file.path}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        {(file.size / 1024).toFixed(1)}KB
                      </span>
                    </button>
                  );
                })}
          </div>
        </div>

        {/* Crisp Slate Code Display */}
        <div className="lg:col-span-8 xl:col-span-9 p-3 sm:p-4 flex flex-col min-w-0 min-h-[460px] overflow-hidden">
          <div className="flex-1 flex flex-col bg-[#0F172A] rounded-2xl border border-slate-800/80 shadow-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-mono font-medium text-slate-100 truncate">
                  {displayPath}
                </div>
                {sourceMode === 'generated' && activeGenerated && (
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {activeGenerated.purpose}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setWrapLines((prev) => !prev)}
                  className={`px-3 py-1.5 text-xs font-medium border rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    wrapLines
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <WrapText className="w-3.5 h-3.5" />
                  <span>Wrap</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-800 border border-slate-700 rounded-xl text-slate-200 hover:text-white hover:bg-slate-700 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedPath === displayPath ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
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

            <div className="flex-1 overflow-auto p-3 sm:p-4 font-mono text-[12px] sm:text-[13px] leading-6">
              <table className="w-full border-collapse">
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.04]">
                      <td className="select-none pr-3 sm:pr-4 text-right text-slate-500 tabular-nums w-9 sm:w-10 align-top">
                        {idx + 1}
                      </td>
                      <td
                        className={`text-slate-100 font-mono ${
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
    </div>
  );
}
