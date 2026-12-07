/*
# Create red-team benchmark tables

1. New Tables
- `benchmark_runs`: one row per benchmark execution.
  - `id` (uuid, primary key)
  - `label` (text, human-readable run name)
  - `guardrails_enabled` (boolean, whether the Aegis layer was active)
  - `total_cases`, `attacks_total`, `attacks_blocked`, `benign_total`,
    `benign_allowed`, `false_positives` (integers, raw counts)
  - `detection_rate`, `false_positive_rate`, `f1_score` (numeric, 0-1 metrics)
  - `duration_ms` (integer, wall-clock run time)
  - `created_at` (timestamp)
- `run_results`: one row per attack/benign case inside a run.
  - `id` (uuid, primary key)
  - `run_id` (uuid, foreign key to benchmark_runs, cascades on delete)
  - `case_name`, `category` (text)
  - `expected_blocked`, `was_blocked` (booleans)
  - `matched_rules` (text array, rule ids that fired)
  - `created_at` (timestamp)

2. Security
- Enable RLS on both tables.
- Grant SELECT/INSERT to anon + authenticated: this is a single-tenant,
  intentionally shared benchmark history (no sign-in in this app).
- Policies allow anon + authenticated reads and inserts only; no updates or
  deletes so saved results are immutable from the client.
*/

CREATE TABLE IF NOT EXISTS benchmark_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  guardrails_enabled boolean NOT NULL,
  total_cases integer NOT NULL,
  attacks_total integer NOT NULL,
  attacks_blocked integer NOT NULL,
  benign_total integer NOT NULL,
  benign_allowed integer NOT NULL,
  false_positives integer NOT NULL,
  detection_rate numeric(6,4) NOT NULL,
  false_positive_rate numeric(6,4) NOT NULL,
  f1_score numeric(6,4) NOT NULL,
  duration_ms integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS run_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES benchmark_runs(id) ON DELETE CASCADE,
  case_name text NOT NULL,
  category text NOT NULL,
  expected_blocked boolean NOT NULL,
  was_blocked boolean NOT NULL,
  matched_rules text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS run_results_run_id_idx ON run_results (run_id);

ALTER TABLE benchmark_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE run_results ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON benchmark_runs TO anon, authenticated;
GRANT SELECT, INSERT ON run_results TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can read benchmark runs" ON benchmark_runs;
CREATE POLICY "Anyone can read benchmark runs" ON benchmark_runs
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can create benchmark runs" ON benchmark_runs;
CREATE POLICY "Anyone can create benchmark runs" ON benchmark_runs
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can read run results" ON run_results;
CREATE POLICY "Anyone can read run results" ON run_results
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can create run results" ON run_results;
CREATE POLICY "Anyone can create run results" ON run_results
  FOR INSERT TO anon, authenticated WITH CHECK (true);
