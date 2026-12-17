'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  TrendingDown,
  ArrowRight,
  Mail,
  CheckCircle2,
  AlertCircle,
  Download,
  Gauge,
  Zap,
  ShieldCheck,
  Layers,
  Cpu,
} from 'lucide-react';
import { MODEL_CATALOG } from '@/lib/models';
import { generateOptimizationReport } from '@/lib/costEngine';
import {
  WorkloadLine,
  TaskType,
  QualityRequirement,
} from '@/lib/types';

const STORAGE_KEY = 'tokentrim_workloads_v1';

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: 'line-1',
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
    id: 'line-2',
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

const formatUsd = (value: number) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const PROVIDER_COLORS: Record<string, string> = {
  openai: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  anthropic: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  google: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  mistral: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  deepseek: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  groq: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export default function HomePage() {
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  // Traffic spike multiplier (1x to 10x)
  const [trafficMultiplier, setTrafficMultiplier] = useState(1);

  // Plain-English intake state
  const [plainText, setPlainText] = useState('');
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);

  // Lead capture & shareable report state
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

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
      // ignore corrupted local storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // ignore storage quota errors
    }
  }, [lines, hydrated]);

  const scaledLines = useMemo(
    () =>
      lines.map((line) => ({
        ...line,
        monthlyRequests: Math.round(line.monthlyRequests * trafficMultiplier),
      })),
    [lines, trafficMultiplier]
  );

  const report = useMemo(
    () => generateOptimizationReport(scaledLines),
    [scaledLines]
  );

  const monthlySavings = Math.max(
    0,
    report.currentTotalMonthly - report.optimizedTotalMonthly
  );
  const savingsPct =
    report.currentTotalMonthly > 0
      ? (monthlySavings / report.currentTotalMonthly) * 100
      : 0;
  const optimizedWidthPct =
    report.currentTotalMonthly > 0
      ? Math.max(
          2,
          (report.optimizedTotalMonthly / report.currentTotalMonthly) * 100
        )
      : 100;

  const leverItems = [
    {
      label: 'Model Downgrade',
      value: report.aggregateLevers.downgradeSavings,
      color: 'bg-gradient-to-r from-emerald-500 to-teal-400',
      textColor: 'text-emerald-400',
      desc: 'Right-sized model tier',
    },
    {
      label: 'Prompt Caching',
      value: report.aggregateLevers.cachingSavings,
      color: 'bg-gradient-to-r from-sky-500 to-cyan-400',
      textColor: 'text-sky-400',
      desc: 'Repeated prefix discounts',
    },
    {
      label: 'Batch Pricing',
      value: report.aggregateLevers.batchSavings,
      color: 'bg-gradient-to-r from-indigo-500 to-violet-400',
      textColor: 'text-indigo-400',
      desc: 'Async 24h queue discount',
    },
    {
      label: 'Smart Routing',
      value: report.aggregateLevers.routingSavings,
      color: 'bg-gradient-to-r from-amber-500 to-orange-400',
      textColor: 'text-amber-400',
      desc: 'Dynamic complexity routing',
    },
  ];

  const handleDownloadMarkdown = () => {
    const mdLines = [
      `# TokenTrim LLM Cost Optimization Report`,
      ``,
      `- **Traffic Scale:** ${trafficMultiplier}× baseline`,
      `- **Current Monthly Spend:** $${formatUsd(report.currentTotalMonthly)}`,
      `- **Optimized Monthly Spend:** $${formatUsd(report.optimizedTotalMonthly)}`,
      `- **Monthly Savings:** $${formatUsd(monthlySavings)} (${savingsPct.toFixed(1)}%)`,
      `- **Annual Savings:** $${formatUsd(report.annualStandardSavings)}`,
      `- **With Meterline (20% committed discount):** $${formatUsd(report.meterlineTotalMonthly)}/mo`,
      ``,
      `## Savings by Lever (Monthly, Non-Overlapping)`,
      `- **Model Downgrade:** $${formatUsd(report.aggregateLevers.downgradeSavings)}/mo`,
      `- **Prompt Caching:** $${formatUsd(report.aggregateLevers.cachingSavings)}/mo`,
      `- **Batch Pricing:** $${formatUsd(report.aggregateLevers.batchSavings)}/mo`,
      `- **Smart Routing:** $${formatUsd(report.aggregateLevers.routingSavings)}/mo`,
      ``,
      `## Workload Breakdown`,
      ...report.lines.map(
        (l) =>
          `- **${l.label}:** ${l.currentModel.name} ($${formatUsd(l.currentMonthlyCost)}/mo) → ${l.recommendedModel.name} ($${formatUsd(l.optimizedMonthlyCost)}/mo) — Save $${formatUsd(l.totalStandardSavings)}/mo. ${l.rationale}`
      ),
      ``,
      `_Generated by TokenTrim by Meterline (deterministic cost engine)._`,
    ];

    const blob = new Blob([mdLines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tokentrim-report-${trafficMultiplier}x.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAutoFill = async () => {
    if (!plainText.trim()) return;
    setIntakeLoading(true);
    setIntakeError(null);
    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: plainText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIntakeError(data.error || 'Could not parse description.');
        return;
      }
      if (Array.isArray(data.lines) && data.lines.length > 0) {
        setLines(data.lines);
      }
    } catch {
      setIntakeError(
        'Network error reaching intake API. Please use the manual form below.'
      );
    } finally {
      setIntakeLoading(false);
    }
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload #${prev.length + 1}`,
        provider: 'openai',
        modelId: 'gpt-4o',
        monthlyRequests: 10000,
        avgInputTokens: 1000,
        avgOutputTokens: 300,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.2,
        batchShare: 0,
      },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l))
    );
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setShareUrl(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          company,
          role,
          report,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Failed to save report.');
        return;
      }
      setShareUrl(data.shareUrl);
    } catch {
      setSaveError('Network error saving report. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-slate-950 text-slate-100">
      {/* Animated ambient aurora + subtle grid */}
      <div className="pointer-events-none fixed inset-0 bg-grid opacity-70" />
      <div className="pointer-events-none fixed -top-40 -left-32 h-[34rem] w-[34rem] rounded-full bg-sky-500/15 blur-[120px] animate-float-slow" />
      <div className="pointer-events-none fixed top-1/3 -right-32 h-[30rem] w-[30rem] rounded-full bg-emerald-500/12 blur-[120px] animate-float-reverse" />
      <div className="pointer-events-none fixed bottom-0 left-1/3 h-[26rem] w-[26rem] rounded-full bg-indigo-500/10 blur-[120px] animate-float-slow" />

      {/* Sticky Glass Navbar */}
      <nav className="sticky top-0 z-40 border-b border-slate-800/70 bg-slate-950/75 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-400 to-emerald-400 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <Zap className="w-4 h-4 text-slate-950" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-white">
                TokenTrim
              </p>
              <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                by Meterline
              </p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 ml-3 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              6 Providers Live
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#results"
              className="hidden md:inline text-xs font-medium text-slate-400 hover:text-white transition"
            >
              Breakdown
            </a>
            <a
              href="#save-report"
              className="hidden md:inline text-xs font-medium text-slate-400 hover:text-white transition"
            >
              Share Report
            </a>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 hover:bg-slate-800 hover:border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-200 transition active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              Export .md
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-6xl mx-auto px-6 py-12 space-y-12">
        {/* Hero Section */}
        <header className="text-center max-w-3xl mx-auto space-y-5 pt-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            Deterministic cost engine • AI used only for plain-English intake
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Stop overpaying for frontier LLM tokens.
          </h1>
          <p className="text-base sm:text-lg text-slate-400 leading-relaxed">
            Compare OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq across
            model downgrades, prompt caching, batch pricing, and smart routing—no
            login required.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {['OpenAI', 'Anthropic', 'Google', 'Mistral', 'DeepSeek', 'Groq'].map(
              (provider) => (
                <span
                  key={provider}
                  className="rounded-md border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-slate-400"
                >
                  {provider}
                </span>
              )
            )}
          </div>
        </header>

        {/* Plain-English Intake Card */}
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 sm:p-7 shadow-2xl shadow-black/30 space-y-4 transition hover:border-slate-700/80">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-400 font-semibold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Describe your workload in plain English</span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Optional AI Intake
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={1500}
            value={plainText}
            onChange={(e) => setPlainText(e.target.value)}
            placeholder='Example: "We run a support bot on GPT-4o with 40k chats a month and a long system prompt, plus a nightly job that tags 200k tickets."'
            className="w-full rounded-xl bg-slate-950/90 border border-slate-800 px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 transition"
          />
          {intakeError && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{intakeError}</span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {plainText.length}/1500 characters • Falls back cleanly to manual
              form if AI is offline
            </span>
            <button
              type="button"
              onClick={handleAutoFill}
              disabled={intakeLoading || !plainText.trim()}
              className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 disabled:opacity-50 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/20 transition active:scale-[0.98]"
            >
              {intakeLoading ? 'Parsing...' : 'Auto-fill Workload'}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </section>

        {/* Workload Lines */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" />
              <h2 className="text-xl font-bold tracking-tight">
                Your LLM Workloads
              </h2>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                {lines.length}
              </span>
            </div>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 hover:border-sky-500/50 px-4 py-2 text-xs font-semibold text-slate-100 transition active:scale-[0.98]"
            >
              <Plus className="w-3.5 h-3.5 text-sky-400" />
              Add Workload Line
            </button>
          </div>

          <div className="space-y-4">
            {lines.map((line) => (
              <div
                key={line.id}
                className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 space-y-5 transition-all duration-200 hover:border-slate-700 hover:bg-slate-900/80 shadow-xl shadow-black/20"
              >
                <div className="flex items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center shrink-0">
                      <Cpu className="w-4 h-4 text-sky-400" />
                    </div>
                    <input
                      type="text"
                      value={line.label}
                      onChange={(e) =>
                        updateLine(line.id, { label: e.target.value })
                      }
                      className="w-full bg-transparent text-lg font-bold text-slate-100 focus:outline-none border-b border-transparent focus:border-sky-500 transition"
                    />
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`hidden sm:inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                        PROVIDER_COLORS[line.provider] ??
                        'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {line.provider}
                    </span>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(line.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        aria-label="Remove workload line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-400 font-medium">Model</span>
                    <select
                      value={line.modelId}
                      onChange={(e) => {
                        const selected = MODEL_CATALOG.find(
                          (m) => m.id === e.target.value
                        );
                        if (selected) {
                          updateLine(line.id, {
                            modelId: selected.id,
                            provider: selected.provider,
                          });
                        }
                      }}
                      className="w-full rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    >
                      {MODEL_CATALOG.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.provider})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-400 font-medium">
                      Requests / month
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={line.monthlyRequests}
                      onChange={(e) =>
                        updateLine(line.id, {
                          monthlyRequests: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-400 font-medium">
                      Avg Input Tokens
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(line.id, {
                          avgInputTokens: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-400 font-medium">
                      Avg Output Tokens
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(line.id, {
                          avgOutputTokens: Math.max(1, Number(e.target.value)),
                        })
                      }
                      className="w-full rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-400 font-medium">
                      Task Type
                    </span>
                    <select
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(line.id, {
                          taskType: e.target.value as TaskType,
                        })
                      }
                      className="w-full rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    >
                      <option value="chat">Chat Assistant</option>
                      <option value="classification">
                        Classification / Extraction
                      </option>
                      <option value="summarisation">Summarisation</option>
                      <option value="code_generation">Code Generation</option>
                      <option value="rag_qa">RAG / Q&amp;A</option>
                      <option value="agentic">Agentic / Multi-Step</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 text-xs">
                    <span className="text-slate-400 font-medium">
                      Quality Requirement
                    </span>
                    <select
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(line.id, {
                          qualityRequirement: e.target
                            .value as QualityRequirement,
                        })
                      }
                      className="w-full rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    >
                      <option value="frontier">Frontier quality required</option>
                      <option value="good_enough">Good enough is fine</option>
                      <option value="cheapest">Cheapest possible</option>
                    </select>
                  </label>

                  <label className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">
                        Repeated Prefix
                      </span>
                      <span className="text-sky-400 font-bold">
                        {Math.round(line.repeatedPrefixShare * 100)}%
                      </span>
                    </div>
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
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </label>

                  <label className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-medium">
                        24h Batch Eligible
                      </span>
                      <span className="text-emerald-400 font-bold">
                        {Math.round(line.batchShare * 100)}%
                      </span>
                    </div>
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
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Results Dashboard */}
        <section id="results" className="space-y-6 pt-4 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  Cost Optimization Breakdown
                </h2>
                <p className="text-xs text-slate-400">
                  Real-time deterministic simulation • {savingsPct.toFixed(1)}%
                  estimated reduction
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 hover:border-sky-500/50 px-4 py-2 text-xs font-semibold transition active:scale-[0.98]"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              Download Summary (.md)
            </button>
          </div>

          {/* Traffic Spike Simulator */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-sm">
              <Gauge className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="font-semibold">Traffic Spike Simulator:</span>
              <span className="rounded-md bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 text-sky-300 font-bold">
                {trafficMultiplier}×
              </span>
              <span className="text-slate-400 text-xs hidden md:inline">
                Scales request volume across all lines without changing your
                baseline
              </span>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-64">
              <span className="text-xs text-slate-500 font-medium">1×</span>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={trafficMultiplier}
                onChange={(e) => setTrafficMultiplier(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
              <span className="text-xs text-slate-500 font-medium">10×</span>
            </div>
          </div>

          {/* KPI Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 backdrop-blur-md p-5 transition hover:-translate-y-0.5 hover:border-slate-700">
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Current Monthly
              </p>
              <p className="text-3xl font-extrabold mt-2 tabular-nums">
                ${formatUsd(report.currentTotalMonthly)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 backdrop-blur-md p-5 transition hover:-translate-y-0.5 hover:border-emerald-500/50">
              <p className="text-xs font-medium text-emerald-300/90 uppercase tracking-wider">
                Optimized Monthly
              </p>
              <p className="text-3xl font-extrabold text-emerald-400 mt-2 tabular-nums">
                ${formatUsd(report.optimizedTotalMonthly)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 backdrop-blur-md p-5 transition hover:-translate-y-0.5 hover:border-slate-700">
              <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Annual Savings
              </p>
              <p className="text-3xl font-extrabold text-sky-400 mt-2 tabular-nums">
                ${formatUsd(report.annualStandardSavings)}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-500/40 bg-gradient-to-br from-sky-500/15 to-slate-900/90 backdrop-blur-md p-5 shadow-lg shadow-sky-500/10 transition hover:-translate-y-0.5 hover:border-sky-400/60">
              <p className="text-xs font-medium text-sky-300 uppercase tracking-wider">
                With Meterline (20% off)
              </p>
              <p className="text-3xl font-extrabold text-white mt-2 tabular-nums">
                ${formatUsd(report.meterlineTotalMonthly)}
                <span className="text-sm font-medium text-sky-300">/mo</span>
              </p>
            </div>
          </div>

          {/* Visual Current vs Optimized Spend Comparison */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm uppercase tracking-wider text-slate-300">
                Before vs. After Monthly Spend
              </h3>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-0.5 text-xs font-bold text-emerald-300">
                -{savingsPct.toFixed(1)}% Total Cost
              </span>
            </div>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Current Baseline</span>
                  <span className="font-semibold text-slate-200 tabular-nums">
                    ${formatUsd(report.currentTotalMonthly)}/mo
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-rose-500/80 to-amber-500/80 transition-all duration-700" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Optimized Stack</span>
                  <span className="font-semibold text-emerald-400 tabular-nums">
                    ${formatUsd(report.optimizedTotalMonthly)}/mo
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    style={{ width: `${optimizedWidthPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-700 ease-out"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Conditional Meterline CTA */}
          {monthlySavings >= 1000 && (
            <div className="rounded-2xl border border-sky-500/40 bg-gradient-to-r from-sky-500/20 via-slate-900/90 to-emerald-500/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl shadow-sky-500/10">
              <div>
                <h3 className="text-lg font-bold text-white">
                  You can save over{' '}
                  <span className="text-sky-300">
                    ${formatUsd(monthlySavings)}/month
                  </span>
                  .
                </h3>
                <p className="text-sm text-slate-300 mt-1">
                  Meterline can automate this model routing and unlock an extra
                  20% committed-use discount on top.
                </p>
              </div>
              <a
                href="#save-report"
                className="shrink-0 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 hover:from-sky-300 hover:to-emerald-300 px-5 py-3 text-sm font-bold text-slate-950 text-center shadow-lg shadow-sky-500/20 transition active:scale-[0.98]"
              >
                Save Report &amp; Book Call
              </a>
            </div>
          )}

          {/* Animated Non-overlapping Lever Breakdown */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 space-y-5">
            <h3 className="font-bold">
              Savings by Lever (Monthly, Non-Overlapping)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leverItems.map((lever) => {
                const share =
                  monthlySavings > 0
                    ? Math.min(100, (lever.value / monthlySavings) * 100)
                    : 0;
                return (
                  <div
                    key={lever.label}
                    className="rounded-xl bg-slate-950/80 border border-slate-800/80 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-100">
                          {lever.label}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lever.desc}
                        </p>
                      </div>
                      <p
                        className={`text-lg font-extrabold tabular-nums ${lever.textColor}`}
                      >
                        ${formatUsd(lever.value)}
                        <span className="text-xs font-normal text-slate-500">
                          /mo
                        </span>
                      </p>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${share}%` }}
                        className={`h-full rounded-full transition-all duration-700 ease-out ${lever.color}`}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 text-right">
                      {share.toFixed(1)}% of total savings
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Per-Line Results */}
          <div className="space-y-3">
            {report.lines.map((line) => {
              const linePct =
                line.currentMonthlyCost > 0
                  ? (line.totalStandardSavings / line.currentMonthlyCost) * 100
                  : 0;
              return (
                <div
                  key={line.lineId}
                  className="rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition hover:border-slate-700 hover:bg-slate-900/80"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-lg">{line.label}</h4>
                      {linePct > 0 && (
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          -{linePct.toFixed(0)}%
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-400">
                      {line.currentModel.name} ($
                      {formatUsd(line.currentMonthlyCost)}/mo) →{' '}
                      <span className="text-emerald-400 font-semibold">
                        {line.recommendedModel.name} ($
                        {formatUsd(line.optimizedMonthlyCost)}/mo)
                      </span>
                    </p>
                    <p className="text-sm text-slate-300">{line.rationale}</p>
                  </div>
                  <div className="text-left md:text-right shrink-0">
                    <p className="text-xs text-slate-500 uppercase tracking-wider">
                      Monthly Savings
                    </p>
                    <p className="text-emerald-400 font-extrabold text-xl tabular-nums">
                      ${formatUsd(line.totalStandardSavings)}/mo
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Lead Capture & Shareable Report */}
        <section
          id="save-report"
          className="rounded-2xl border border-slate-800/80 bg-slate-900/70 backdrop-blur-md p-6 sm:p-8 space-y-5 shadow-2xl shadow-black/30 scroll-mt-20"
        >
          <div className="flex items-center gap-2.5 font-bold text-xl">
            <Mail className="w-5 h-5 text-sky-400" />
            <span>Save &amp; Share Your Report</span>
          </div>
          <p className="text-sm text-slate-400">
            Generate a public, shareable URL with your email and company name
            automatically stripped—ideal for sharing with your team or
            investors.
          </p>

          <form
            onSubmit={handleSaveReport}
            className="grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="rounded-xl bg-slate-950/90 border border-slate-800 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company (optional)"
              className="rounded-xl bg-slate-950/90 border border-slate-800 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role (optional)"
              className="rounded-xl bg-slate-950/90 border border-slate-800 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-50 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition active:scale-[0.98]"
            >
              {saving ? 'Saving...' : 'Generate Shareable Link'}
            </button>
          </form>

          {saveError && <p className="text-sm text-rose-400">{saveError}</p>}

          {shareUrl && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Report saved! Shareable link:{' '}
                <a
                  href={shareUrl}
                  className="underline font-semibold text-emerald-200"
                >
                  {shareUrl}
                </a>
              </span>
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-800/70 pt-6 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>TokenTrim by Meterline • Deterministic 6-provider pricing engine</p>
          <p>No login required • Zero tracking • LocalStorage persistence</p>
        </footer>
      </main>
    </div>
  );
}
