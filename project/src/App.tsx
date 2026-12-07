import { useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BenchmarkView } from '@/components/BenchmarkView';
import { PlaygroundView } from '@/components/PlaygroundView';
import { RulesView } from '@/components/RulesView';

type Tab = 'playground' | 'benchmark' | 'rules';

const TABS: { id: Tab; label: string }[] = [
  { id: 'playground', label: 'Playground' },
  { id: 'benchmark', label: 'Red-team benchmark' },
  { id: 'rules', label: 'Rulebook' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('playground');
  const [guardrailsEnabled, setGuardrailsEnabled] = useState(true);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30">
                {guardrailsEnabled ? (
                  <ShieldCheck className="h-5 w-5 text-cyan-400" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-rose-400" />
                )}
              </div>
              <div>
                <h1 className="font-semibold text-white leading-tight">Aegis</h1>
                <p className="text-[11px] text-slate-500 leading-tight">
                  LLM security layer &amp; red-team benchmark
                </p>
              </div>
            </div>

            <button
              onClick={() => setGuardrailsEnabled((v) => !v)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                guardrailsEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Guardrails {guardrailsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <nav className="flex gap-1 -mb-px">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 text-sm border-b-2 transition-colors ${
                  tab === t.id
                    ? 'border-cyan-400 text-cyan-300 font-medium'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
        {tab === 'playground' && <PlaygroundView guardrailsEnabled={guardrailsEnabled} />}
        {tab === 'benchmark' && <BenchmarkView guardrailsEnabled={guardrailsEnabled} />}
        {tab === 'rules' && <RulesView />}
      </main>
    </div>
  );
}
