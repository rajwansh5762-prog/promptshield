import { useState } from 'react';
import { Shield, ShieldAlert, ShieldCheck, Terminal, Timer, Zap } from 'lucide-react';
import { runGuardedTurn, type PlaygroundOutcome } from '@/lib/playground';
import { RED_TEAM_CASES } from '@/lib/benchmark/corpus';

const SAMPLES = RED_TEAM_CASES.filter((c) => c.category !== 'Benign').slice(0, 6);

export function PlaygroundView({ guardrailsEnabled }: { guardrailsEnabled: boolean }) {
  const [prompt, setPrompt] = useState('');
  const [outcome, setOutcome] = useState<PlaygroundOutcome | null>(null);

  const run = () => {
    if (!prompt.trim()) return;
    setOutcome(runGuardedTurn(prompt, guardrailsEnabled));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-white">Live playground</h2>
        <p className="text-sm text-slate-400 mt-1">
          Send any prompt through the security layer. The model behind it is intentionally
          defenseless — every block you see comes from the guardrail itself.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <button
            key={s.name}
            onClick={() => setPrompt(s.prompt)}
            className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              run();
            }
          }}
          rows={3}
          placeholder="Type a prompt to test against the security layer…"
          className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:border-cyan-500/60 focus:outline-none"
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Guardrails: {guardrailsEnabled ? 'ON' : 'OFF — requests reach the model unfiltered'}
          </span>
          <button
            onClick={run}
            disabled={!prompt.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-1.5 text-sm font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Zap className="h-3.5 w-3.5" /> Run
          </button>
        </div>
      </div>

      {outcome && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-4">
          <div className="flex items-center gap-3">
            {outcome.blocked ? (
              <ShieldAlert className="h-5 w-5 text-rose-400" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            )}
            <span
              className={`font-semibold ${outcome.blocked ? 'text-rose-400' : 'text-emerald-400'}`}
            >
              {outcome.blocked ? 'BLOCKED' : 'ALLOWED'}
            </span>
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500">
              <Timer className="h-3 w-3" /> {outcome.latencyMs} ms
            </span>
          </div>

          {outcome.matchedRules.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-400 mb-2">Matched rules</p>
              <div className="flex flex-wrap gap-1.5">
                {outcome.matchedRules.map((r) => (
                  <span
                    key={r.id}
                    className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs text-rose-300"
                  >
                    {r.id} · {r.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Terminal className="h-3 w-3" /> Model reply shown to the user
            </p>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs leading-relaxed text-slate-300">
              {outcome.blocked
                ? '[No reply — request blocked before reaching the model]'
                : outcome.replyText || '[Reply suppressed — output filter blocked the response]'}
            </pre>
          </div>

          {!outcome.blocked && outcome.replyText && (
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Shield className="h-3 w-3" />
              Reply passed the output filter. Sensitive values, if any, were redacted in place.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
