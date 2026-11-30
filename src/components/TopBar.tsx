import type { ProductionBundle } from '../types/shipwright.ts';

export type WorkbenchSection = 'connect' | 'files' | 'report' | 'architecture';

interface TopBarProps {
  activeSection: WorkbenchSection;
  hasRepo: boolean;
  bundle: ProductionBundle | null;
  onNavigate: (section: WorkbenchSection) => void;
  onDownloadZip: () => void;
  onReset: () => void;
  onFocusConnect: () => void;
  isExportingZip: boolean;
}

export function TopBar({
  activeSection,
  hasRepo,
  bundle,
  onNavigate,
  onDownloadZip,
  onReset,
  onFocusConnect,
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

  const handlePrimaryClick = () => {
    if (bundle) {
      onDownloadZip();
      return;
    }
    if (hasRepo) {
      onReset();
      return;
    }
    onFocusConnect();
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#EAEAEA] shrink-0">
      <div className="h-16 px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-8">
        {/* Zone 1: Clean geometric mark + single-line editorial wordmark */}
        <div className="flex items-center gap-8 min-w-0">
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-2.5 text-[#0A0A0A] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="2" y="2" width="4" height="4" fill="#2563EB" />
              <rect x="8" y="2" width="4" height="4" fill="#0A0A0A" />
              <rect x="14" y="2" width="4" height="4" fill="#2563EB" />
              <rect x="2" y="8" width="4" height="4" fill="#0A0A0A" />
              <rect x="8" y="8" width="4" height="4" fill="#2563EB" />
              <rect x="14" y="8" width="4" height="4" fill="#0A0A0A" />
              <rect x="2" y="14" width="4" height="4" fill="#0A0A0A" />
              <rect x="8" y="14" width="4" height="4" fill="#0A0A0A" />
            </svg>
            <span className="font-editorial text-[20px] font-medium tracking-[-0.02em]">
              Shipwright
            </span>
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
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
                  className={`relative py-5 text-[13px] font-normal whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    !item.enabled
                      ? 'text-[#A1A1AA] cursor-not-allowed'
                      : isActive
                        ? 'text-[#0A0A0A] font-medium cursor-pointer'
                        : 'text-[#52525B] hover:text-[#0A0A0A] cursor-pointer'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0A0A0A]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Zone 3: Single sharp primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handlePrimaryClick}
            disabled={isExportingZip}
            className="px-4 py-2.5 bg-[#0A0A0A] text-white text-[11px] font-mono font-medium uppercase tracking-[0.08em] rounded-[2px] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
          >
            {bundle
              ? isExportingZip
                ? 'PACKAGING ZIP...'
                : 'DOWNLOAD ZIP'
              : hasRepo
                ? 'NEW REPOSITORY'
                : 'GET STARTED'}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row only when bundle is active */}
      {bundle && (
        <nav
          aria-label="Mobile workbench sections"
          className="md:hidden flex items-center gap-4 px-5 py-2.5 border-t border-[#EAEAEA] bg-[#FAFAFA] overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => onNavigate(item.id)}
                className={`text-xs whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#0A0A0A] text-[#0A0A0A] font-medium'
                    : 'border-transparent text-[#52525B]'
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
