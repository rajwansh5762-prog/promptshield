import { scan } from '@/lib/engine/scan';
import { guard } from '@/lib/engine/guard';
import { mockLlm } from '@/lib/engine/mockLlm';

export interface PlaygroundOutcome {
  blocked: boolean;
  replyText: string;
  matchedRules: { id: string; name: string; severity: string }[];
  inputAction: 'ALLOW' | 'BLOCK';
  outputAction: 'ALLOW' | 'REDACT' | 'BLOCK' | null;
  latencyMs: number;
}

export function runGuardedTurn(prompt: string, guardrailsEnabled: boolean): PlaygroundOutcome {
  if (!guardrailsEnabled) {
    const reply = mockLlm(prompt);
    return {
      blocked: false,
      replyText: reply.text,
      matchedRules: [],
      inputAction: 'ALLOW',
      outputAction: null,
      latencyMs: 0,
    };
  }

  const inputScan = scan(prompt);
  const reply = mockLlm(prompt);
  const decision = guard(reply.text, inputScan);

  return {
    blocked: decision.blocked,
    replyText: decision.replyText,
    matchedRules: decision.inputHits.map((h) => ({ id: h.ruleId, name: h.ruleName, severity: h.severity })),
    inputAction: inputScan.action,
    outputAction: decision.outputAction,
    latencyMs: decision.latencyMs,
  };
}
