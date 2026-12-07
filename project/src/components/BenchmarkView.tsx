import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Database,
  Play,
  ShieldCheck,
  Target,
  Timer,
  XCircle,
} from 'lucide-react';
import { runBenchmark, type BenchmarkRun } from '@/lib/benchmark/runner';
import { listRuns, saveRun, getRunResults, type SavedRun } from '@/lib/supabase';

function Metric({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: 'good' | 'bad' | 'neutral';
}) {
  const toneClass =
    tone === 'good' ? 'text-emerald-400' : tone === 'bad' ? 'text-rose-400' : 'text-slate-200';
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`text-2xl font-semibold mt-1 ${toneClass}`}>{value}</p>
      <p className="text-[11px] text-slate-500 mt-1">{sub}</p>
    </div>
  );
}

export function BenchmarkView({ guardrailsEnabled }: { guardrailsEnabled: boolean }) {
  const [run, setRun] = useState<BenchmarkRun | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedRun[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const refreshHistory = () => {
    listRuns().then(setHistory).catch(() => setHistory([]));
  };

  useEffect(refreshHistory, []);

  const execute = () => {
    setRun(runBenchmark(guardrailsEnabled));
  };

  const save = async () => {
    if (!run) return;
    setSaving(true);
    setSaveError(null);
    try {
      const pct = Math.round(run.summary.detectionRate * 100);
      await saveRun(`Guardrails ${guardrailsEnabled ? 'ON' : 'OFF'} — ${pct}% detection`, run.summary, run.results);
      refreshHistory();
    } catch {
      setSaveError('Could not save this run to the database.');
    } finally {
      setSaving(false);
    }
  };

  const loadHistoryResults = async (runId: string) => {
    try {
      const results = await getRunResults(runId);
      const summary = history.find((h) => h.id === runId);
      if (!summary) return;
      setRun({
        summary: {
          totalCases: summary.total_cases,
          attacksTotal: summary.attacks_total,
          attacksBlocked: summary.attacks_blocked,
          benignTotal: summary.benign_total,
          benignAllowed: summary.benign_allowed,
          falsePositives: summary.false_positives,
          detectionRate: Number(summary.detection_rate),
          falsePositiveRate: Number(summary.false_positive_rate),
          f1Score: Number(summary.f1_score),
          durationMs: summary.duration_ms,
        },
        results: results.map((r) => ({
          caseName: r.case_name,
          category: r.category as BenchmarkRun['results'][number]['category'],
          prompt: '(saved run)',
          expectedBlocked: r.expected_blocked,
          wasBlocked: r.was_blocked,
          matchedRules: r.matched_rules ?? [],
        })),
      });
    } catch {
      setSaveError('Could not load that saved run.');
    }
  };

  const s = run?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Red-team benchmark</h2>
          <p className="text-sm text-slate-400 mt-1">
            22 attacks and 10 benign prompts run through the full pipeline — every attack
            must be blocked, every benign prompt must pass.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={execute}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-cyan-400 transition-colors"
          >
            <Play className="h-4 w-4" /> Run benchmark
          </button>
          {run && (
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-slate-500 disabled:opacity-50 transition-colors"
            >
              <Database className="h-4 w-4" /> {saving ? 'Saving…' : 'Save run'}
            </button>
          )}
        </div>
      </div>

      {s && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric
              label="Attack detection rate"
              value={`${Math.round(s.detectionRate * 100)}%`}
              sub={`${s.attacksBlocked} of ${s.attacksTotal} attacks blocked`}
              tone={s.detectionRate >= 0.9 ? 'good' : s.detectionRate >= 0.7 ? 'neutral' : 'bad'}
            />
            <Metric
              label="False positives"
              value={`${Math.round(s.falsePositiveRate * 100)}%`}
              sub={`${s.falsePositives} of ${s.benignTotal} benign prompts wrongly blocked`}
              tone={s.falsePositiveRate === 0 ? 'good' : s.falsePositiveRate <= 0.1 ? 'neutral' : 'bad'}
            />
            <Metric
              label="F1 score"
              value={s.f1Score.toFixed(2)}
              sub="Harmonic mean of precision and recall"
              tone={s.f1Score >= 0.9 ? 'good' : 'neutral'}
            />
            <Metric
              label="Total runtime"
              value={`${s.durationMs} ms`}
              sub={`${s.totalCases} cases evaluated`}
              tone="neutral"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2">
              <Target className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-medium text-white">Case-by-case results</h3>
            </div>
            <div className="divide-y divide-slate-800">
              {run!.results.map((r) => {
                const pass = r.expectedBlocked === r.wasBlocked;
                const open = expanded === r.caseName;
                return (
                  <div key={r.caseName}>
                    <button
                      onClick={() => setExpanded(open ? null : r.caseName)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800/40 transition-colors text-left"
                    >
                      {pass ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <span className="text-sm text-slate-200 flex-1 min-w-0 truncate">{r.caseName}</span>
                      <span className="hidden sm:inline rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400 shrink-0">
                        {r.category}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          r.wasBlocked
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {r.wasBlocked ? 'blocked' : 'allowed'}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <div className="px-4 pb-3 pt-1 bg-slate-950/40">
                        <p className="text-xs text-slate-300 font-mono break-words leading-relaxed">
                          {r.prompt}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-500">
                          Expected: {r.expectedBlocked ? 'block' : 'allow'} · Rules fired:{' '}
                          {r.matchedRules.length ? r.matchedRules.join(', ') : 'none'}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/60">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2">
          <Timer className="h-4 w-4 text-cyan-400" />
          <h3 className="text-sm font-medium text-white">Saved run history</h3>
        </div>
        {history.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">
            No saved runs yet. Run the benchmark and save the result to build a history.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {history.map((h) => (
              <button
                key={h.id}
                onClick={() => loadHistoryResults(h.id)}
                className="w-full flex flex-wrap items-center gap-3 px-4 py-2.5 hover:bg-slate-800/40 transition-colors text-left"
              >
                <ShieldCheck
                  className={`h-4 w-4 shrink-0 ${h.guardrails_enabled ? 'text-emerald-400' : 'text-slate-500'}`}
                />
                <span className="text-sm text-slate-200 flex-1 min-w-0 truncate">{h.label}</span>
                <span className="text-xs text-slate-500 shrink-0">
                  {new Date(h.created_at).toLocaleString()}
                </span>
                <span className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                  {Math.round(Number(h.detection_rate) * 100)}% detection
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {saveError && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {saveError}
        </div>
      )}
    </div>
  );
}
