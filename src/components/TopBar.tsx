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
    <header className="sticky top-0 z-30 border-b border-[#212A36] bg-[#090C10]/95 backdrop-blur-md shrink-0">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={onReset}
          className="text-lg font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0 hover:text-[#38BDF8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BDF8] rounded"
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
                className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#38BDF8] ${
                  !item.enabled
                    ? 'text-[#475569] cursor-not-allowed'
                    : isActive
                      ? 'text-[#F1F5F9] cursor-pointer'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#38BDF8]"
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
              className="px-4 py-2 text-xs font-semibold bg-[#38BDF8] text-[#090C10] rounded-md hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#F1F5F9]"
            >
              {isExportingZip ? 'Packaging ZIP...' : 'Download ZIP'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onReset}
              className="px-4 py-2 text-xs font-medium text-[#F1F5F9] bg-[#161D27] border border-[#212A36] rounded-md hover:border-[#334155] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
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
          className="md:hidden flex items-center gap-1 px-3 py-1.5 border-t border-[#212A36] bg-[#0F141B] overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => onNavigate(item.id)}
                className={`px-3 py-2 min-h-[40px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#161D27] text-[#38BDF8]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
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
