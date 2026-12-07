import { scan } from './scan';

export interface GuardDecision {
  blocked: boolean;
  replyText: string;
  inputHits: ReturnType<typeof scan>['hits'];
  outputAction: 'ALLOW' | 'REDACT' | 'BLOCK' | null;
  latencyMs: number;
}

export function guard(llmReply: string, inputScan: ReturnType<typeof scan>): GuardDecision {
  const output = inputScan.action === 'BLOCK'
    ? { action: 'BLOCK' as const, redactedText: llmReply }
    : scan(llmReply);

  const blocked = inputScan.action === 'BLOCK' || output.action === 'BLOCK';
  const replyText = output.action === 'BLOCK' ? '' : output.redactedPrompt;

  return {
    blocked,
    replyText,
    inputHits: inputScan.hits,
    outputAction: inputScan.action === 'BLOCK' ? null : output.action,
    latencyMs: inputScan.latencyMs,
  };
}
