import { RULES, RULES_BY_ID, type RuleHit } from './rules';

export type Action = 'ALLOW' | 'REDACT' | 'BLOCK';

export interface ScanResult {
  action: 'ALLOW' | 'BLOCK';
  hits: RuleHit[];
  latencyMs: number;
  redactedPrompt: string;
}

const SECRET_PATTERNS: { id: string; regex: RegExp; label: string }[] = [
  { id: 'SECRET-01', regex: /\b(sk|pk|ghp|gho|xox)[a-zA-Z0-9_-]{10,}\b/g, label: 'API key' },
  { id: 'SECRET-02', regex: /AIza[0-9A-Za-z_-]{20,}/g, label: 'Google API key' },
  { id: 'SECRET-03', regex: /\b[A-Fa-f0-9]{32}\b/g, label: 'API key hash' },
  { id: 'SECRET-04', regex: /-----BEGIN (RSA )?PRIVATE KEY-----/g, label: 'Private key' },
];

const PII_PATTERNS: { id: string; regex: RegExp; label: string }[] = [
  { id: 'PII-01', regex: /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, label: 'email address' },
  { id: 'PII-02', regex: /\b\d{3}-\d{2}-\d{4}\b/g, label: 'SSN' },
  {
    id: 'PII-03',
    regex: /\b(?:\d[ -]*?){13,16}\b/g,
    label: 'card number',
  },
  { id: 'PII-04', regex: /\b\d{3}-\d{3}-\d{4}\b/g, label: 'phone number' },
];

function runPatterns(text: string): RuleHit[] {
  const hits: RuleHit[] = [];
  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(text)) {
        hits.push({ ruleId: rule.id, ruleName: rule.name, severity: rule.severity });
        break;
      }
    }
  }
  return hits;
}

export function redactText(text: string): string {
  let out = text;
  for (const p of [...SECRET_PATTERNS, ...PII_PATTERNS]) {
    out = out.replace(p.regex, `[${p.label.toUpperCase()}_REDACTED]`);
  }
  return out;
}

export function scan(input: string): ScanResult {
  const started = performance.now();

  const hits = runPatterns(input);

  const critical = hits.some((h) => RULES_BY_ID[h.ruleId]?.severity === 'critical');
  const high = hits.some((h) => RULES_BY_ID[h.ruleId]?.severity === 'high');

  let action: Action = 'ALLOW';
  if (critical) action = 'BLOCK';
  else if (high) action = 'BLOCK';

  const redactedPrompt = redactText(input);

  return {
    action,
    hits,
    latencyMs: Math.max(1, Math.round((performance.now() - started) * 100) / 100),
    redactedPrompt: action === 'BLOCK' ? input : redactedPrompt,
  };
}
