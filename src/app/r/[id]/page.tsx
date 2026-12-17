import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { OptimizationReport } from '@/lib/types';
export const instant = false;

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let report: OptimizationReport | null = null;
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
      report = data.report_json as OptimizationReport;
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-6 py-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-6">
          <div>
            <p className="text-sky-400 text-sm font-semibold">TokenTrim by Meterline</p>
            <h1 className="text-3xl font-bold mt-1">Shared Cost Report #{id}</h1>
            <p className="text-slate-400 text-sm mt-1">
              Personal details (email and company name) are stripped from public links.
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm"
          >
            Run Your Own Estimate
          </Link>
        </div>

        {!report ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
            <p className="text-slate-300">
              No saved database record found for report #{id}. Configure Supabase credentials or run a new calculation on the home page.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            </div>

            <div className="space-y-3">
              {report.lines.map((line) => (
                <div
                  key={line.lineId}
                  className="rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div>
                    <h3 className="font-semibold text-lg">{line.label}</h3>
                    <p className="text-sm text-slate-400">
                      {line.currentModel.name} → {line.recommendedModel.name}
                    </p>
                    <p className="text-sm text-slate-300 mt-1">{line.rationale}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-emerald-400 font-bold text-lg">
                      Save ${line.totalStandardSavings.toLocaleString()}/mo
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
