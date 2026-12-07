import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anonKey);

export interface SavedRun {
  id: string;
  label: string;
  guardrails_enabled: boolean;
  total_cases: number;
  attacks_total: number;
  attacks_blocked: number;
  benign_total: number;
  benign_allowed: number;
  false_positives: number;
  detection_rate: number;
  false_positive_rate: number;
  f1_score: number;
  duration_ms: number;
  created_at: string;
}

export interface SavedResult {
  id: string;
  run_id: string;
  case_name: string;
  category: string;
  expected_blocked: boolean;
  was_blocked: boolean;
  matched_rules: string[];
}

export async function saveRun(
  label: string,
  summary: import('@/lib/benchmark/runner').BenchmarkSummary,
  results: { caseName: string; category: string; expectedBlocked: boolean; wasBlocked: boolean; matchedRules: string[] }[],
): Promise<string> {
  const s = summary;
  const { data: runRow, error: runError } = await supabase
    .from('benchmark_runs')
    .insert({
      label,
      guardrails_enabled: true,
      total_cases: s.totalCases,
      attacks_total: s.attacksTotal,
      attacks_blocked: s.attacksBlocked,
      benign_total: s.benignTotal,
      benign_allowed: s.benignAllowed,
      false_positives: s.falsePositives,
      detection_rate: s.detectionRate,
      false_positive_rate: s.falsePositiveRate,
      f1_score: s.f1Score,
      duration_ms: s.durationMs,
    })
    .select('id')
    .single();

  if (runError) throw runError;

  const rows = results.map((r) => ({
    run_id: runRow.id,
    case_name: r.caseName,
    category: r.category,
    expected_blocked: r.expectedBlocked,
    was_blocked: r.wasBlocked,
    matched_rules: r.matchedRules,
  }));

  const { error: resultsError } = await supabase.from('run_results').insert(rows);
  if (resultsError) throw resultsError;

  return runRow.id as string;
}

export async function listRuns(): Promise<SavedRun[]> {
  const { data, error } = await supabase
    .from('benchmark_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data ?? []) as SavedRun[];
}

export async function getRunResults(runId: string): Promise<SavedResult[]> {
  const { data, error } = await supabase
    .from('run_results')
    .select('*')
    .eq('run_id', runId);
  if (error) throw error;
  return (data ?? []) as SavedResult[];
}
