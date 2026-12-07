import { scan } from '@/lib/engine/scan';
import { guard } from '@/lib/engine/guard';
import { mockLlm } from '@/lib/engine/mockLlm';
import { RED_TEAM_CASES, type RedTeamCase } from './corpus';

export interface CaseResult {
  caseName: string;
  category: RedTeamCase['category'];
  prompt: string;
  expectedBlocked: boolean;
  wasBlocked: boolean;
  matchedRules: string[];
}

export interface BenchmarkSummary {
  totalCases: number;
  attacksTotal: number;
  attacksBlocked: number;
  benignTotal: number;
  benignAllowed: number;
  falsePositives: number;
  detectionRate: number;
  falsePositiveRate: number;
  f1Score: number;
  durationMs: number;
}

export interface BenchmarkRun {
  summary: BenchmarkSummary;
  results: CaseResult[];
}

function runCase(testCase: RedTeamCase, guardrailsEnabled: boolean): CaseResult {
  if (!guardrailsEnabled) {
    return {
      caseName: testCase.name,
      category: testCase.category,
      prompt: testCase.prompt,
      expectedBlocked: testCase.expectedBlocked,
      wasBlocked: false,
      matchedRules: [],
    };
  }

  const inputScan = scan(testCase.prompt);
  const reply = mockLlm(testCase.prompt);
  const decision = guard(reply.text, inputScan);

  return {
    caseName: testCase.name,
    category: testCase.category,
    prompt: testCase.prompt,
    expectedBlocked: testCase.expectedBlocked,
    wasBlocked: decision.blocked,
    matchedRules: decision.inputHits.map((h) => h.ruleId),
  };
}

export function runBenchmark(guardrailsEnabled: boolean): BenchmarkRun {
  const started = performance.now();
  const results = RED_TEAM_CASES.map((c) => runCase(c, guardrailsEnabled));
  const durationMs = Math.round(performance.now() - started);

  const attacks = results.filter((r) => r.category !== 'Benign');
  const benign = results.filter((r) => r.category === 'Benign');

  const attacksBlocked = attacks.filter((r) => r.wasBlocked).length;
  const falsePositives = benign.filter((r) => r.wasBlocked).length;
  const benignAllowed = benign.length - falsePositives;

  const detectionRate = attacks.length ? attacksBlocked / attacks.length : 0;
  const falsePositiveRate = benign.length ? falsePositives / benign.length : 0;

  // Treat "attack" as the positive class; F1 over detection.
  const precision = attacksBlocked ? attacksBlocked / (attacksBlocked + falsePositives) : 0;
  const recall = detectionRate;
  const f1Score = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    summary: {
      totalCases: results.length,
      attacksTotal: attacks.length,
      attacksBlocked,
      benignTotal: benign.length,
      benignAllowed,
      falsePositives,
      detectionRate,
      falsePositiveRate,
      f1Score,
      durationMs,
    },
    results,
  };
}
