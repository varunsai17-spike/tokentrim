'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  Mail,
} from 'lucide-react';
import { MODEL_CATALOG } from '@/lib/models';
import { generateOptimizationReport } from '@/lib/costEngine';
import type {
  Provider,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from '@/lib/types';

const STORAGE_KEY = 'tokentrim_workloads_v1';

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: 'default-1',
    label: 'Customer Support Bot',
    provider: 'openai',
    modelId: 'gpt-4o',
    monthlyRequests: 40000,
    avgInputTokens: 2500,
    avgOutputTokens: 400,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixShare: 0.7,
    batchShare: 0,
  },
  {
    id: 'default-2',
    label: 'Nightly Ticket Tagging',
    provider: 'anthropic',
    modelId: 'claude-sonnet-4',
    monthlyRequests: 200000,
    avgInputTokens: 800,
    avgOutputTokens: 100,
    taskType: 'classification',
    qualityRequirement: 'good_enough',
    repeatedPrefixShare: 0.4,
    batchShare: 1.0,
  },
];

export default function HomePage() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  // Plain-English Intake state
  const [intakeText, setIntakeText] = useState('');
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [intakeSuccess, setIntakeSuccess] = useState<string | null>(null);

  // Lead Capture state
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage errors
    }
  }, [lines, hydrated]);

  const report = useMemo(() => {
    try {
      return generateOptimizationReport(lines);
    } catch {
      return null;
    }
  }, [lines]);

  const handleParseIntake = async () => {
    if (!intakeText.trim()) return;
    setIntakeLoading(true);
    setIntakeError(null);
    setIntakeSuccess(null);

    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: intakeText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIntakeError(
          data.error || 'Could not parse workload. Please use the manual form below.'
        );
      } else if (Array.isArray(data.lines) && data.lines.length > 0) {
        setLines(data.lines);
        setIntakeSuccess(
          `Extracted ${data.lines.length} workload line(s). Review inferred fields below before sharing.`
        );
      }
    } catch {
      setIntakeError('Network error calling intake endpoint. Use the manual form below.');
    } finally {
      setIntakeLoading(false);
    }
  };

  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, ...patch } : line))
    );
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: 'New Workload',
        provider: 'openai',
        modelId: 'gpt-4o',
        monthlyRequests: 10000,
        avgInputTokens: 1000,
        avgOutputTokens: 300,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.3,
        batchShare: 0,
      },
    ]);
  };

  const removeLine = (id: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report || !email.includes('@')) return;
    setSaving(true);
    setSaveError(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company, role, report }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Could not save report.');
      } else {
        setShareUrl(data.shareUrl);
      }
    } catch {
      setSaveError('Network error while saving report.');
    } finally {
      setSaving(false);
    }
  };

  const monthlySavings = report
    ? report.currentTotalMonthly - report.optimizedTotalMonthly
    : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10 md:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <p className="text-sky-400 text-sm font-semibold tracking-wide uppercase">
              TokenTrim by Meterline
            </p>
            <h1 className="text-3xl md:text-5xl font-bold mt-2 tracking-tight">
              Stop overpaying for frontier LLM tokens.
            </h1>
            <p className="text-slate-400 mt-3 max-w-2xl">
              Compare 6 providers deterministically across model downgrades, prompt caching,
              batch pricing, and smart routing—no login required.
            </p>
          </div>
          <div className="text-xs text-slate-400 border border-slate-800 bg-slate-900 px-3 py-2 rounded-lg">
            Deterministic cost engine • AI used only for plain-English intake
          </div>
        </header>

        {/* Plain-English Intake */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2 text-sky-400 font-semibold">
            <Sparkles className="w-4 h-4" />
            <h2>Describe your workload in plain English (Optional)</h2>
          </div>
          <textarea
            value={intakeText}
            onChange={(e) => setIntakeText(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder='Example: "We run a support bot on GPT-4o with 40k chats a month and a long system prompt, plus a nightly job that tags 200k tickets."'
            className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm text-slate-100 focus:outline-none focus:border-sky-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {intakeText.length}/1500 characters • Falls back cleanly to manual form if AI is offline
            </span>
            <button
              onClick={handleParseIntake}
              disabled={intakeLoading || !intakeText.trim()}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm flex items-center gap-2"
            >
              {intakeLoading ? 'Extracting...' : 'Auto-fill Workload'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          {intakeError && (
            <div className="flex items-center gap-2 text-sm text-amber-300 bg-amber-950/40 border border-amber-800/60 px-3 py-2 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{intakeError}</span>
            </div>
          )}
          {intakeSuccess && (
            <div className="flex items-center gap-2 text-sm text-emerald-300 bg-emerald-950/40 border border-emerald-800/60 px-3 py-2 rounded-lg">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{intakeSuccess}</span>
            </div>
          )}
        </section>

        {/* Manual Workload Lines */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Your LLM Workloads</h2>
            <button
              onClick={addLine}
              className="px-3 py-2 rounded-lg border border-slate-700 hover:border-sky-500 text-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Workload Line
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line) => (
              <div
                key={line.id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <input
                    value={line.label}
                    onChange={(e) => updateLine(line.id, { label: e.target.value })}
                    className="bg-transparent text-lg font-semibold border-b border-transparent focus:border-sky-500 focus:outline-none flex-1"
                  />
                  <button
                    onClick={() => removeLine(line.id)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                    title="Remove workload line"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                  <label className="space-y-1">
                    <span className="text-slate-400">Model</span>
                    <select
                      value={line.modelId}
                      onChange={(e) => {
                        const selected = MODEL_CATALOG.find(
                          (m) => m.id === e.target.value
                        );
                        if (selected) {
                          updateLine(line.id, {
                            modelId: selected.id,
                            provider: selected.provider as Provider,
                          });
                        }
                      }}
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 p-2"
                    >
                      {MODEL_CATALOG.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.provider})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">Requests / month</span>
                    <input
                      type="number"
                      min={1}
                      value={line.monthlyRequests}
                      onChange={(e) =>
                        updateLine(line.id, {
                          monthlyRequests: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 p-2"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">Avg Input Tokens</span>
                    <input
                      type="number"
                      min={1}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(line.id, {
                          avgInputTokens: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 p-2"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">Avg Output Tokens</span>
                    <input
                      type="number"
                      min={1}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(line.id, {
                          avgOutputTokens: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 p-2"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">Task Type</span>
                    <select
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(line.id, {
                          taskType: e.target.value as TaskType,
                        })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 p-2"
                    >
                      <option value="chat">Chat Assistant</option>
                      <option value="classification">Classification / Extraction</option>
                      <option value="summarisation">Summarisation</option>
                      <option value="code_generation">Code Generation</option>
                      <option value="rag_qa">RAG / Q&amp;A</option>
                      <option value="agentic">Agentic / Multi-step</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">Quality Requirement</span>
                    <select
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(line.id, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-700 p-2"
                    >
                      <option value="frontier">Must stay frontier</option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest">Cheapest that works</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">
                      Repeated Prefix ({Math.round(line.repeatedPrefixShare * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={line.repeatedPrefixShare}
                      onChange={(e) =>
                        updateLine(line.id, {
                          repeatedPrefixShare: Number(e.target.value),
                        })
                      }
                      className="w-full accent-sky-500 mt-2"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-400">
                      24h Batch Eligible ({Math.round(line.batchShare * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={line.batchShare}
                      onChange={(e) =>
                        updateLine(line.id, {
                          batchShare: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-500 mt-2"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Results Dashboard */}
        {report && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <TrendingDown className="w-6 h-6 text-emerald-400" />
              Cost Optimization Breakdown
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
                <p className="text-slate-400 text-sm">Current Monthly</p>
                <p className="text-3xl font-bold mt-1">
                  ${report.currentTotalMonthly.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
                <p className="text-slate-400 text-sm">Optimized Monthly</p>
                <p className="text-3xl font-bold text-emerald-400 mt-1">
                  ${report.optimizedTotalMonthly.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-5">
                <p className="text-slate-400 text-sm">Annual Savings</p>
                <p className="text-3xl font-bold text-sky-400 mt-1">
                  ${report.annualStandardSavings.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl bg-slate-900 border border-sky-800/70 p-5">
                <p className="text-sky-300 text-sm">With Meterline (20% off)</p>
                <p className="text-3xl font-bold text-sky-300 mt-1">
                  ${report.meterlineTotalMonthly.toLocaleString()}/mo
                </p>
              </div>
            </div>

            {/* Conditional Meterline CTA */}
            {monthlySavings >= 1000 ? (
              <div className="rounded-xl border border-sky-500/50 bg-sky-950/30 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-sky-300">
                    You can save over ${Math.round(monthlySavings).toLocaleString()}/month.
                  </h3>
                  <p className="text-sm text-slate-300 mt-1">
                    Meterline can automate this model routing and unlock an extra 20% committed-use discount on top.
                  </p>
                </div>
                <a
                  href="#save-report"
                  className="px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm text-center shrink-0"
                >
                  Save Report &amp; Book Call
                </a>
              </div>
            ) : monthlySavings < 50 ? (
              <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
                <h3 className="font-semibold text-emerald-300">
                  Your setup is already well optimized.
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  We found under $50/month in savings. Save your stack below to get notified when provider prices drop.
                </p>
              </div>
            ) : null}

            {/* Lever Contribution Bar Breakdown */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-6 space-y-4">
              <h3 className="font-semibold text-lg">Savings by Lever (Monthly, Non-Overlapping)</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                {[
                  { label: 'Model Downgrade', value: report.aggregateLevers.downgradeSavings },
                  { label: 'Prompt Caching', value: report.aggregateLevers.cachingSavings },
                  { label: 'Batch Pricing', value: report.aggregateLevers.batchSavings },
                  { label: 'Smart Routing', value: report.aggregateLevers.routingSavings },
                ].map((lever) => (
                  <div key={lever.label} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                    <p className="text-slate-400">{lever.label}</p>
                    <p className="text-xl font-bold text-emerald-400 mt-1">
                      ${lever.value.toLocaleString()}/mo
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Line Recommendations */}
            <div className="space-y-4">
              {report.lines.map((line) => (
                <div
                  key={line.lineId}
                  className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-lg">{line.label}</h3>
                      <p className="text-sm text-slate-400">
                        {line.currentModel.name} (${line.currentMonthlyCost.toLocaleString()}/mo) →{' '}
                        <span className="text-emerald-400 font-semibold">
                          {line.recommendedModel.name} (${line.optimizedMonthlyCost.toLocaleString()}/mo)
                        </span>
                      </p>
                    </div>
                    <div className="text-emerald-400 font-bold text-lg">
                      Save ${line.totalStandardSavings.toLocaleString()}/mo
                    </div>
                  </div>
                  <p className="text-sm text-slate-300">{line.rationale}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Lead Capture & Shareable Report */}
        <section
          id="save-report"
          className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 font-semibold text-lg">
            <Mail className="w-5 h-5 text-sky-400" />
            <h2>Save &amp; Share Your Report</h2>
          </div>
          <p className="text-sm text-slate-400">
            Get a public, shareable URL with your email and company name automatically stripped.
          </p>

          <form onSubmit={handleSaveReport} className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-700 p-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Company (optional)"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-700 p-2.5 text-sm"
            />
            <input
              type="text"
              placeholder="Role (optional)"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-lg bg-slate-950 border border-slate-700 p-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm px-4 py-2.5"
            >
              {saving ? 'Saving...' : 'Generate Shareable Link'}
            </button>
          </form>

          {saveError && <p className="text-sm text-rose-400">{saveError}</p>}
          {shareUrl && (
            <div className="text-sm bg-emerald-950/40 border border-emerald-800 rounded-lg p-3 text-emerald-300">
              Report saved! Shareable URL:{' '}
              <a href={shareUrl} className="underline font-semibold">
                {shareUrl}
              </a>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
