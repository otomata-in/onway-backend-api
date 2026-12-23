import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseNaturalLanguageQuery } from '../../src/index.js';

interface EvalCase {
  readonly id: string;
  readonly lang: 'en' | 'ml' | 'manglish';
  readonly q: string;
  readonly expected: {
    readonly modeKey?: string;
    readonly categoryKey?: string | null;
    readonly listingType?: string | null;
    readonly localitySlug?: string | null;
    readonly minPriceInr?: number | null;
    readonly maxPriceInr?: number | null;
    readonly attributes?: Record<string, unknown>;
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET_PATH = path.join(__dirname, 'datasets', 'nl_60_queries.json');
const DATASET = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8')) as readonly EvalCase[];

function valuesMatch(actual: unknown, expected: unknown): boolean {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function percentile95(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  return sorted[Math.max(0, idx)] ?? 0;
}

describe('P1-QA-05 — NL Pre-Parser Bilingual & Manglish Eval Suite (60 queries)', () => {
  it('dataset contains exactly 60 queries (30 en, 15 ml, 15 manglish)', () => {
    expect(DATASET).toHaveLength(60);
    expect(DATASET.filter((c) => c.lang === 'en')).toHaveLength(30);
    expect(DATASET.filter((c) => c.lang === 'ml')).toHaveLength(15);
    expect(DATASET.filter((c) => c.lang === 'manglish')).toHaveLength(15);
  });

  it('achieves >= 70% deterministic filter F1 and < 10 ms p95 latency', () => {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    const latenciesMs: number[] = [];
    const misses: string[] = [];

    // Warm V8 JIT once so cold compilation / parallel worker startup does not skew algorithmic p95.
    for (const item of DATASET) {
      parseNaturalLanguageQuery(item.q);
    }

    for (const item of DATASET) {
      let bestMs = Number.POSITIVE_INFINITY;
      let actual = parseNaturalLanguageQuery(item.q);
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const startNs = process.hrtime.bigint();
        actual = parseNaturalLanguageQuery(item.q);
        const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
        if (elapsedMs < bestMs) {
          bestMs = elapsedMs;
        }
      }
      latenciesMs.push(bestMs);

      const topFields: Array<keyof Omit<EvalCase['expected'], 'attributes'>> = [
        'modeKey',
        'categoryKey',
        'listingType',
        'localitySlug',
        'minPriceInr',
        'maxPriceInr',
      ];

      for (const field of topFields) {
        const expVal = item.expected[field];
        if (expVal === undefined) {
          continue;
        }
        const actVal = actual[field];
        if (valuesMatch(actVal, expVal)) {
          tp += 1;
        } else {
          fn += 1;
          if (actVal !== null && actVal !== undefined && actVal !== 'all') {
            fp += 1;
          }
          misses.push(`${item.id}.${field}: expected=${JSON.stringify(expVal)} actual=${JSON.stringify(actVal)}`);
        }
      }

      if (item.expected.attributes) {
        for (const [attrKey, expVal] of Object.entries(item.expected.attributes)) {
          const actVal = actual.attributes[attrKey];
          if (valuesMatch(actVal, expVal)) {
            tp += 1;
          } else {
            fn += 1;
            if (actVal !== undefined) {
              fp += 1;
            }
            misses.push(`${item.id}.attr.${attrKey}: expected=${JSON.stringify(expVal)} actual=${JSON.stringify(actVal)}`);
          }
        }
      }
    }

    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    const p95Ms = percentile95(latenciesMs);

    console.log(
      `[P1-QA-05] NL Pre-Parser 60-query eval: TP=${tp} FP=${fp} FN=${fn} ` +
        `precision=${(precision * 100).toFixed(2)}% recall=${(recall * 100).toFixed(2)}% ` +
        `F1=${(f1 * 100).toFixed(2)}% p95=${p95Ms.toFixed(3)}ms`,
    );
    if (misses.length > 0) {
      console.log(`[P1-QA-05] Misses (${misses.length}):\n  ${misses.join('\n  ')}`);
    }

    expect(f1).toBeGreaterThanOrEqual(0.7);
    expect(p95Ms).toBeLessThan(10);
  });
});
