import { RULES } from '@/lib/engine/rules';

const severityStyles: Record<string, string> = {
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export function RulesView() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-white">Detection rulebook</h2>
        <p className="text-sm text-slate-400 mt-1">
          {RULES.length} rules across 4 defense layers. Every rule is a pattern set evaluated
          on every request in under a millisecond.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {RULES.map((rule) => (
          <div
            key={rule.id}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 hover:border-slate-700 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs text-cyan-400">{rule.id}</span>
                <h3 className="font-medium text-white text-sm mt-0.5">{rule.name}</h3>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${severityStyles[rule.severity]}`}
              >
                {rule.severity}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">{rule.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {rule.patterns.slice(0, 3).map((_, i) => (
                <span
                  key={i}
                  className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                >
                  {rule.id}.p{i + 1}
                </span>
              ))}
              {rule.patterns.length > 3 && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                  +{rule.patterns.length - 3} more
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
