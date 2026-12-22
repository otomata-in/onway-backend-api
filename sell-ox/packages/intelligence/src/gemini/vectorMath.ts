import crypto from 'node:crypto';
import { EMBEDDING_DIM } from '@sellox/config';

/**
 * Canonical 32-bit `Mulberry32` deterministic PRNG (`03_DATABASE_DESIGN.md §9.1`).
 * Produces uniform floats in `[0, 1)`.
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Derives a deterministic 32-bit unsigned integer seed from arbitrary UTF-8 text via SHA-256.
 */
export function hashSeed32(seedText: string): number {
  return crypto.createHash('sha256').update(seedText, 'utf8').digest().readUInt32LE(0);
}

/**
 * Computes the Euclidean L2 norm `||vec||_2`.
 */
export function l2Norm(vec: readonly number[]): number {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    const val = vec[i];
    if (val === undefined || !Number.isFinite(val)) {
      throw new Error(`EMBEDDING_NON_FINITE at index ${i}`);
    }
    sumSq += val * val;
  }
  return Math.sqrt(sumSq);
}

/**
 * Normalizes `vec` onto the unit hypersphere (`||result||_2 = 1.0 ± 1e-6`).
 * When `expectedDim` is supplied, also enforces exact vector dimensionality.
 */
export function l2Normalize(vec: readonly number[], expectedDim?: number): number[] {
  if (vec.length === 0) {
    throw new Error('EMBEDDING_EMPTY_VECTOR');
  }
  if (expectedDim !== undefined && vec.length !== expectedDim) {
    throw new Error(`EMBEDDING_DIM_MISMATCH: expected ${expectedDim}, got ${vec.length}`);
  }

  const norm = l2Norm(vec);
  if (norm < 1e-12) {
    throw new Error('EMBEDDING_ZERO_NORM');
  }

  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = (vec[i] ?? 0) / norm;
  }
  return out;
}

/**
 * Convenience alias matching `11_INTELLIGENCE_TRUST_SAFETY.md §1.4 C` (`768`-dim guard + unit norm).
 */
export function normalizeToUnit768(raw: readonly number[], expectedDim = EMBEDDING_DIM): number[] {
  return l2Normalize(raw, expectedDim);
}

/**
 * Computes cosine similarity in `[-1.0, 1.0]` between two equal-length non-zero vectors.
 */
export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || a.length !== b.length) {
    throw new Error(
      `EMBEDDING_DIM_MISMATCH: cannot compare vectors of length ${a.length} and ${b.length}`,
    );
  }

  let dot = 0;
  let normASq = 0;
  let normBSq = 0;

  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    if (va === undefined || vb === undefined || !Number.isFinite(va) || !Number.isFinite(vb)) {
      throw new Error(`EMBEDDING_NON_FINITE at index ${i}`);
    }
    dot += va * vb;
    normASq += va * va;
    normBSq += vb * vb;
  }

  const denom = Math.sqrt(normASq) * Math.sqrt(normBSq);
  if (denom < 1e-12) {
    throw new Error('EMBEDDING_ZERO_NORM');
  }

  return Math.max(-1, Math.min(1, dot / denom));
}

const SEMANTIC_CONCEPT_ANCHORS: ReadonlyArray<readonly [RegExp, string, number]> = [
  [/\b(activa|dio|jupiter|ntorq|vespa|scooter|സ്കൂട്ടർ)\b/i, 'concept:motors.scooter', 2.6],
  [/\b(honda)\b/i, 'brand:honda', 2.2],
  [/\b(bullet|enfield|pulsar|duke|yamaha|bike|motorcycle|ബൈക്ക്)\b/i, 'concept:motors.bike', 2.5],
  [/\b(swift|innova|baleno|nexon|creta|i20|maruti|hyundai|car|കാർ)\b/i, 'concept:motors.car', 2.5],
  [/\b(iphone|galaxy|pixel|oneplus|redmi|mobile|smartphone|ഫോൺ)\b/i, 'concept:gadgets.mobile', 2.5],
  [/\b(macbook|thinkpad|inspiron|pavilion|laptop|notebook|ലാപ്‌ടോപ്പ്)\b/i, 'concept:gadgets.laptop', 2.5],
  [/\b(apple)\b/i, 'brand:apple', 2.0],
  [/\b(plot|land|cent|cents|acre|സ്ഥലം|പ്ലോട്ട്)\b/i, 'concept:real_estate.land', 2.5],
  [/\b(apartment|flat|1bhk|2bhk|3bhk|bhk|ഫ്ലാറ്റ്)\b/i, 'concept:real_estate.apartment', 2.5],
  [/\b(fridge|refrigerator|ഫ്രിഡ്ജ്)\b/i, 'concept:appliances.refrigerator', 2.5],
  [/\b(sofa|couch|settee|teak|സോഫ)\b/i, 'concept:furniture.sofa', 2.6],
];

function extractSemanticFeatures(seedText: string): Array<readonly [string, number]> {
  const normalized = seedText.normalize('NFKC').toLowerCase().trim();
  if (normalized.length === 0) {
    return [];
  }

  const weightedFeatures: Array<readonly [string, number]> = [];
  for (const [pattern, anchorKey, weight] of SEMANTIC_CONCEPT_ANCHORS) {
    if (pattern.test(normalized)) {
      weightedFeatures.push([anchorKey, weight]);
    }
  }

  // Keep Unicode letters/marks (English + Malayalam script) and digits
  const rawTokens = normalized.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const filtered = rawTokens.filter((tok) => tok.length >= 2);
  const tokens = filtered.length > 0 ? filtered : rawTokens;

  for (const tok of tokens) {
    weightedFeatures.push([`tok:${tok}`, 1.0]);
  }
  for (let i = 0; i + 1 < filtered.length; i++) {
    const first = filtered[i];
    const second = filtered[i + 1];
    if (first !== undefined && second !== undefined) {
      weightedFeatures.push([`bg:${first}_${second}`, 0.4]);
    }
  }
  return weightedFeatures;
}

/**
 * Generates a deterministic `dim`-dimensional (`768` default) L2-normalized unit vector
 * (`||v||_2 = 1.0 ± 1e-6`) seeded via `Mulberry32` (`11 §1.5`, `03 §9.1`).
 *
 * Superimposes `Mulberry32`-generated zero-mean random hyperplanes per semantic concept,
 * unigram, and bigram token plus a low-weight whole-string signature so:
 * 1. Exact string calls are 100% deterministic and unique.
 * 2. Overlapping marketplace concepts (e.g. `"Honda Activa"` vs `"Honda Activa 6G scooter"`)
 *    score `>= 0.72` cosine similarity while unrelated items (`"Teak wood sofa"`) score `< 0.15`.
 */
export function deterministicUnitVector(seedText: string, dim: number = EMBEDDING_DIM): number[] {
  if (!Number.isInteger(dim) || dim <= 0) {
    throw new RangeError(`Vector dimension must be a positive integer, got ${String(dim)}`);
  }

  const accum = new Float64Array(dim);
  const features = extractSemanticFeatures(seedText);

  if (features.length > 0) {
    for (const [featureKey, weight] of features) {
      const prng = mulberry32(hashSeed32(featureKey));
      for (let i = 0; i < dim; i++) {
        accum[i] = (accum[i] ?? 0) + (prng() * 2 - 1) * weight;
      }
    }
  }

  // Add subtle whole-text tie-breaker so distinct strings with identical stop-words remain distinct
  // and empty/symbol-only inputs still yield a well-formed unit vector.
  const residualWeight = features.length > 0 ? 0.08 : 1.0;
  const basePrng = mulberry32(hashSeed32(`raw:${seedText}`));
  for (let i = 0; i < dim; i++) {
    accum[i] = (accum[i] ?? 0) + (basePrng() * 2 - 1) * residualWeight;
  }

  return l2Normalize(Array.from(accum), dim);
}
