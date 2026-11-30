import { motion } from 'motion/react';
import type { ProductionBundle } from '../types/shipwright.ts';

export type WorkbenchSection = 'connect' | 'files' | 'report' | 'architecture';

interface TopBarProps {
  activeSection: WorkbenchSection;
  hasRepo: boolean;
  bundle: ProductionBundle | null;
  onNavigate: (section: WorkbenchSection) => void;
  onDownloadZip: () => void;
  onReset: () => void;
  isExportingZip: boolean;
}

export function TopBar({
  activeSection,
  hasRepo,
  bundle,
  onNavigate,
  onDownloadZip,
  onReset,
  isExportingZip,
}: TopBarProps) {
  const navItems: Array<{
    id: WorkbenchSection;
    label: string;
    enabled: boolean;
  }> = [
    { id: 'connect', label: 'Repository', enabled: true },
    { id: 'files', label: 'Production Files', enabled: Boolean(bundle) },
    { id: 'report', label: 'Change Report', enabled: Boolean(bundle) },
    { id: 'architecture', label: 'Architecture', enabled: Boolean(bundle) },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/75 backdrop-blur-xl shrink-0">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-element colorful wordmark */}
        <button
          type="button"
          onClick={onReset}
          className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0EA5E9] bg-clip-text text-transparent hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded"
        >
          Shipwright
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Workbench sections"
          className="hidden md:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => onNavigate(item.id)}
                className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                  !item.enabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : isActive
                      ? 'text-slate-900 cursor-pointer'
                      : 'text-slate-500 hover:text-slate-900 cursor-pointer'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="topbar-active-underline"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0EA5E9]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {bundle ? (
            <button
              type="button"
              onClick={onDownloadZip}
              disabled={isExportingZip}
              className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white rounded-2xl hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-md shadow-blue-500/20 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              {isExportingZip ? 'Packaging ZIP...' : 'Download ZIP'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onReset}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white/80 border border-slate-200 rounded-2xl hover:bg-white hover:border-slate-300 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              {hasRepo ? 'New Repository' : 'Connect GitHub'}
            </button>
          )}
        </div>
      </div>

      {/* Responsive mobile nav strip when bundle exists */}
      {bundle && (
        <nav
          aria-label="Mobile workbench sections"
          className="md:hidden flex items-center gap-1.5 px-3 py-2 border-t border-slate-200/70 bg-white/75 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => onNavigate(item.id)}
                className={`px-3.5 py-2 min-h-[40px] text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-all ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
