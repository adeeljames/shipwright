import { useState } from 'react';
import { motion } from 'motion/react';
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
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 sm:space-y-10 w-full"
    >
      {/* Executive Summary */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <p className="text-xs font-semibold text-blue-600 mb-1">
          POC to Production Migration Report · {projectType} · {cloudPlatform}
        </p>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
          What Changed for Production Deployment
        </h2>
        <p className="text-sm text-slate-700 leading-relaxed">
          {report.executiveSummary}
        </p>
      </section>

      {/* Architectural Shifts */}
      <section>
        <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-4">
          01. Architectural &amp; Runtime Shifts
        </h3>

        {/* Mobile Stacked Cards (< md) */}
        <div className="md:hidden space-y-3">
          {report.architecturalShifts.map((shift, idx) => (
            <div
              key={idx}
              className="glass-card rounded-2xl p-4 space-y-2.5 text-xs"
            >
              <div className="text-sm font-bold text-slate-900">
                {shift.area}
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">
                  POC Baseline
                </span>
                <span className="text-slate-600 leading-relaxed">
                  {shift.beforePoc}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">
                  Production Target
                </span>
                <span className="text-blue-700 font-medium leading-relaxed">
                  {shift.afterProduction}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-0.5">Rationale</span>
                <span className="text-slate-700 leading-relaxed">
                  {shift.rationale}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden md:block glass-panel rounded-3xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500 bg-slate-50/60">
                <th className="py-3.5 px-4 w-1/6">Area</th>
                <th className="py-3.5 px-4 w-1/4">POC Baseline</th>
                <th className="py-3.5 px-4 w-1/4">Production Target</th>
                <th className="py-3.5 px-4">Engineering Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-xs">
              {report.architecturalShifts.map((shift, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-blue-50/40 transition-colors align-top"
                >
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    {shift.area}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 leading-relaxed">
                    {shift.beforePoc}
                  </td>
                  <td className="py-3.5 px-4 text-blue-700 font-medium leading-relaxed">
                    {shift.afterProduction}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 leading-relaxed">
                    {shift.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* File Changes & Security Hardening */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileCheck2 className="w-4 h-4 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">
              02. Files Created &amp; Modified
            </h3>
          </div>
          <ul className="divide-y divide-slate-200/70">
            {report.fileChanges.map((item) => (
              <li key={item.path} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono font-semibold text-slate-900 break-all">
                    {item.path}
                  </span>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      item.changeType === 'created'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {item.changeType === 'created' ? 'Created' : 'Modified'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.summary}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              03. Security Hardening
            </h3>
          </div>
          <ul className="space-y-3">
            {report.securityHardening.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed"
              >
                <span className="font-mono font-semibold text-emerald-600 tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Environment Variables */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="w-4 h-4 text-rose-600" />
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            04. Required Environment Variables &amp; Secrets
          </h3>
        </div>

        {/* Mobile Env Cards (< md) */}
        <div className="md:hidden space-y-3">
          {report.envVariables.map((env) => (
            <div
              key={env.name}
              className="glass-card rounded-2xl p-4 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-slate-900 break-all">
                  {env.name}
                </span>
                <span
                  className={`shrink-0 font-semibold ${
                    env.required ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {env.required ? 'Required' : 'Optional'}
                </span>
              </div>
              <div className="font-mono text-blue-700 break-all">
                Example: {env.exampleValue}
              </div>
              <p className="text-slate-600 leading-relaxed">
                {env.description}
              </p>
            </div>
          ))}
        </div>

        {/* Desktop Env Table (md+) */}
        <div className="hidden md:block glass-panel rounded-3xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500 bg-slate-50/60">
                <th className="py-3.5 px-4">Variable</th>
                <th className="py-3.5 px-4">Requirement</th>
                <th className="py-3.5 px-4">Example</th>
                <th className="py-3.5 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-xs">
              {report.envVariables.map((env) => (
                <tr key={env.name} className="hover:bg-blue-50/40">
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                    {env.name}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-semibold ${
                        env.required ? 'text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      {env.required ? 'Required' : 'Optional'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-blue-700">
                    {env.exampleValue}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 leading-relaxed">
                    {env.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Runbook */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Terminal className="w-4 h-4 text-violet-600" />
          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            05. {cloudPlatform} Deployment Runbook
          </h3>
        </div>
        <div className="space-y-3">
          {report.deploySteps.map((step, idx) => (
            <div
              key={step.step}
              className="glass-panel rounded-2xl p-4 sm:p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {String(step.step).padStart(2, '0')}. {step.title}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCommand(step.command, idx)}
                  className="px-3 py-1.5 text-[11px] font-medium bg-white border border-slate-200 rounded-xl text-slate-700 hover:text-slate-900 hover:border-slate-300 flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                >
                  {copiedCmdIdx === idx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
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
              <pre className="p-3.5 rounded-2xl bg-[#0F172A] text-xs font-mono text-sky-300 overflow-x-auto">
                {step.command}
              </pre>
              <p className="text-xs text-slate-600 leading-relaxed">
                {step.notes}
              </p>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
