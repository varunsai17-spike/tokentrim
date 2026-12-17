import { Suspense } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

async function ReportContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let report: Record<string, any> | null = null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseKey) {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data } = await supabase
      .from('reports')
      .select('report_json')
      .eq('id', id)
      .single();

    if (data?.report_json) {
      report = data.report_json as Record<string, any>;
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Shared Report • {id}
          </p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">
            TokenTrim Optimization Summary
          </h1>
        </div>
        <Link
          href="/"
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition"
        >
          Open Calculator
        </Link>
      </div>

      {!report ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center space-y-3">
          <h2 className="text-lg font-semibold">Report not found</h2>
          <p className="text-sm text-zinc-400">
            This shareable link is either expired, invalid, or Supabase persistence is not configured on this deployment.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="text-xs text-zinc-400">Current Monthly Spend</p>
            <p className="text-2xl font-bold mt-1">
              $
              {Number(
                report.totalCurrentCost ?? report.currentCost ?? report.baselineCost ?? 0
              ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="text-xs text-zinc-400">Optimized Monthly Spend</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">
              $
              {Number(
                report.totalOptimizedCost ?? report.optimizedCost ?? report.finalCost ?? 0
              ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="text-xs text-zinc-400">Monthly Savings</p>
            <p className="text-2xl font-bold text-cyan-400 mt-1">
              $
              {Number(
                report.totalSavings ?? report.savings ?? report.monthlySavings ?? 0
              ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 px-6 py-16">
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto text-center text-zinc-400 py-20">
            Loading report...
          </div>
        }
      >
        <ReportContent params={params} />
      </Suspense>
    </main>
  );
}
