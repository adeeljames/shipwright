import { useState } from 'react';
import {
  Check,
  Copy,
  FileCheck2,
  KeyRound,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { ProductionBundle } from '../types/shipwright.ts';

interface ChangeReportPanelProps {
  bundle: ProductionBundle;
}

export function ChangeReportPanel({ bundle }: ChangeReportPanelProps) {
  const { report, cloudPlatform, projectType } = bundle;
  const [copiedCmdIdx, setCopiedCmdIdx] = useState<number | null>(null);

  const handleCopyCommand = async (cmd: string, idx: number) => {
    await navigator.clipboard.writeText(cmd);
    setCopiedCmdIdx(idx);
    setTimeout(() => setCopiedCmdIdx(null), 1600);
  };

  return (
    <div className="bg-white">
      {/* Executive Summary */}
      <section className="px-5 sm:px-10 lg:px-14 py-10 sm:py-12 border-b border-[#EAEAEA]">
        <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#2563EB] mb-2">
          POC to Production Migration Report · {projectType} · {cloudPlatform}
        </div>
        <h2 className="font-editorial text-2xl sm:text-4xl font-normal text-[#0A0A0A] mb-4">
          What Changed for Production Deployment
        </h2>
        <p className="text-sm sm:text-base text-[#3F3F46] leading-relaxed max-w-4xl">
          {report.executiveSummary}
        </p>
      </section>

      {/* 01. Architectural Shifts */}
      <section className="px-5 sm:px-10 lg:px-14 py-10 border-b border-[#EAEAEA]">
        <h3 className="font-editorial text-xl sm:text-2xl font-normal text-[#0A0A0A] mb-5">
          01. Architectural &amp; Runtime Shifts
        </h3>

        {/* Mobile Stacked Cards (< md) */}
        <div className="md:hidden divide-y divide-[#EAEAEA] border border-[#EAEAEA]">
          {report.architecturalShifts.map((shift, idx) => (
            <div key={idx} className="p-4 space-y-2.5 text-xs">
              <div className="text-sm font-semibold text-[#0A0A0A]">
                {shift.area}
              </div>
              <div>
                <span className="text-[#71717A] block mb-0.5">
                  POC Baseline
                </span>
                <span className="text-[#52525B] leading-relaxed">
                  {shift.beforePoc}
                </span>
              </div>
              <div>
                <span className="text-[#71717A] block mb-0.5">
                  Production Target
                </span>
                <span className="text-[#2563EB] font-medium leading-relaxed">
                  {shift.afterProduction}
                </span>
              </div>
              <div>
                <span className="text-[#71717A] block mb-0.5">Rationale</span>
                <span className="text-[#3F3F46] leading-relaxed">
                  {shift.rationale}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block border border-[#EAEAEA]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAEAEA] text-[11px] font-mono uppercase tracking-[0.06em] text-[#71717A] bg-[#FAFAFA]">
                <th className="py-3.5 px-4 w-1/6 font-medium">Area</th>
                <th className="py-3.5 px-4 w-1/4 font-medium">POC Baseline</th>
                <th className="py-3.5 px-4 w-1/4 font-medium">
                  Production Target
                </th>
                <th className="py-3.5 px-4 font-medium">
                  Engineering Rationale
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA] text-xs">
              {report.architecturalShifts.map((shift, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-[#FAFAFA] transition-colors align-top"
                >
                  <td className="py-4 px-4 font-semibold text-[#0A0A0A]">
                    {shift.area}
                  </td>
                  <td className="py-4 px-4 text-[#52525B] leading-relaxed">
                    {shift.beforePoc}
                  </td>
                  <td className="py-4 px-4 text-[#2563EB] font-medium leading-relaxed">
                    {shift.afterProduction}
                  </td>
                  <td className="py-4 px-4 text-[#3F3F46] leading-relaxed">
                    {shift.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 02. File Changes & 03. Security Hardening */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#EAEAEA] divide-y lg:divide-y-0 lg:divide-x divide-[#EAEAEA]">
        <section className="lg:col-span-7 px-5 sm:px-10 lg:px-14 py-10">
          <div className="flex items-center gap-2 mb-5">
            <FileCheck2 className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-editorial text-xl font-normal text-[#0A0A0A]">
              02. Files Created &amp; Modified
            </h3>
          </div>
          <ul className="divide-y divide-[#EAEAEA] border-t border-b border-[#EAEAEA]">
            {report.fileChanges.map((item) => (
              <li key={item.path} className="py-3.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono font-semibold text-[#0A0A0A] break-all">
                    {item.path}
                  </span>
                  <span
                    className={`text-[11px] font-mono shrink-0 ${
                      item.changeType === 'created'
                        ? 'text-[#059669]'
                        : 'text-[#D97706]'
                    }`}
                  >
                    {item.changeType === 'created' ? 'Created' : 'Modified'}
                  </span>
                </div>
                <p className="text-xs text-[#52525B] leading-relaxed">
                  {item.summary}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-5 px-5 sm:px-10 py-10 bg-[#FAFAFA]">
          <div className="flex items-center gap-2 mb-5">
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
            <h3 className="font-editorial text-xl font-normal text-[#0A0A0A]">
              03. Security Hardening
            </h3>
          </div>
          <ul className="space-y-3.5">
            {report.securityHardening.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-xs text-[#3F3F46] leading-relaxed"
              >
                <span className="font-mono font-semibold text-[#059669] tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 04. Environment Variables */}
      <section className="px-5 sm:px-10 lg:px-14 py-10 border-b border-[#EAEAEA]">
        <div className="flex items-center gap-2 mb-5">
          <KeyRound className="w-4 h-4 text-[#2563EB]" />
          <h3 className="font-editorial text-xl sm:text-2xl font-normal text-[#0A0A0A]">
            04. Required Environment Variables &amp; Secrets
          </h3>
        </div>

        {/* Mobile Env Cards (< md) */}
        <div className="md:hidden divide-y divide-[#EAEAEA] border border-[#EAEAEA]">
          {report.envVariables.map((env) => (
            <div key={env.name} className="p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#0A0A0A] break-all">
                  {env.name}
                </span>
                <span
                  className={`shrink-0 font-mono text-[11px] ${
                    env.required ? 'text-[#DC2626]' : 'text-[#71717A]'
                  }`}
                >
                  {env.required ? 'Required' : 'Optional'}
                </span>
              </div>
              <div className="font-mono text-[#2563EB] break-all">
                Example: {env.exampleValue}
              </div>
              <p className="text-[#52525B] leading-relaxed">
                {env.description}
              </p>
            </div>
          ))}
        </div>

        {/* Desktop Env Table (md+) */}
        <div className="hidden md:block border border-[#EAEAEA]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAEAEA] text-[11px] font-mono uppercase tracking-[0.06em] text-[#71717A] bg-[#FAFAFA]">
                <th className="py-3.5 px-4 font-medium">Variable</th>
                <th className="py-3.5 px-4 font-medium">Requirement</th>
                <th className="py-3.5 px-4 font-medium">Example</th>
                <th className="py-3.5 px-4 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA] text-xs">
              {report.envVariables.map((env) => (
                <tr key={env.name} className="hover:bg-[#FAFAFA]">
                  <td className="py-3.5 px-4 font-mono font-semibold text-[#0A0A0A]">
                    {env.name}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-mono text-[11px] ${
                        env.required ? 'text-[#DC2626]' : 'text-[#71717A]'
                      }`}
                    >
                      {env.required ? 'Required' : 'Optional'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#2563EB]">
                    {env.exampleValue}
                  </td>
                  <td className="py-3.5 px-4 text-[#3F3F46] leading-relaxed">
                    {env.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 05. Deployment Runbook (High-Contrast Black Band) */}
      <section className="bg-[#050507] text-white px-5 sm:px-10 lg:px-14 py-12 sm:py-16">
        <div className="flex items-center gap-2 mb-6">
          <Terminal className="w-4 h-4 text-[#3B82F6]" />
          <h3 className="font-editorial text-2xl sm:text-3xl font-normal text-white">
            05. {cloudPlatform} Deployment Runbook
          </h3>
        </div>
        <div className="border border-white/15 divide-y divide-white/15">
          {report.deploySteps.map((step, idx) => (
            <div key={step.step} className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="font-editorial text-lg font-normal text-white tabular-nums">
                  {String(step.step).padStart(2, '0')}. {step.title}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCommand(step.command, idx)}
                  className="px-3 py-1.5 text-[11px] font-mono bg-white text-[#0A0A0A] rounded-[2px] hover:bg-[#E4E4E7] flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  {copiedCmdIdx === idx ? (
                    <>
                      <Check className="w-3 h-3 text-[#059669]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 bg-[#111115] border border-white/10 text-xs font-mono text-[#60A5FA] overflow-x-auto">
                {step.command}
              </pre>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                {step.notes}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
