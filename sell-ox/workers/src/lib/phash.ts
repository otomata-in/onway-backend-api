import { splitPhashSignedBands } from '@sellox/db';
import sharp from 'sharp';

export { splitPhashSignedBands };

/** Canonical Hamming-distance threshold for duplicate photo detection (`04 §3.4`, `11 §6.2`). */
export const DUPLICATE_PHASH_MAX_DISTANCE = 6;

const PHASH_SAMPLE_SIZE = 32;
const PHASH_LOW_FREQ_SIZE = 8;
const PHASH_HEX_RE = /^[0-9a-f]{16}$/i;
const SHARP_MAX_INPUT_PIXELS = 64_000_000;

/**
 * Precomputed 1D DCT-II cosine matrix for `N = 32`, restricted to the first
 * `K = 8` low-frequency rows so the separable 2D DCT executes in constant time.
 */
const COS_TABLE: readonly Float64Array[] = (() => {
  const rows: Float64Array[] = [];
  const scaleFactor = Math.PI / (2 * PHASH_SAMPLE_SIZE);
  for (let u = 0; u < PHASH_LOW_FREQ_SIZE; u += 1) {
    const row = new Float64Array(PHASH_SAMPLE_SIZE);
    for (let x = 0; x < PHASH_SAMPLE_SIZE; x += 1) {
      row[x] = Math.cos((2 * x + 1) * u * scaleFactor);
    }
    rows.push(row);
  }
  return rows;
})();

const ALPHA_0 = Math.sqrt(1 / PHASH_SAMPLE_SIZE);
const ALPHA_K = Math.sqrt(2 / PHASH_SAMPLE_SIZE);

function computeMedian(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const len = sorted.length;
  if (len === 0) {
    return 0;
  }
  const mid = Math.floor(len / 2);
  if (len % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/**
 * Computes a 64-bit DCT perceptual hash (`pHash`) for an image buffer and returns
 * it as a 16-character lowercase hexadecimal string (`04 §3.4`).
 *
 * Algorithm:
 * 1. Auto-orient (`rotate()`), convert to grayscale, resize to `32x32` raw pixels.
 * 2. Apply separable 2D DCT-II to extract the top-left `8x8` low-frequency block.
 * 3. Compute the median over the 63 AC coefficients (excluding DC `[0, 0]`).
 * 4. Pack 64 bits (DC bit cleared for brightness invariance) into big-endian hex.
 */
export async function computePhash64(input: Buffer | Uint8Array): Promise<string> {
  const { data, info } = await sharp(input, {
    limitInputPixels: SHARP_MAX_INPUT_PIXELS,
    failOn: 'truncated',
  })
    .rotate()
    .grayscale()
    .resize(PHASH_SAMPLE_SIZE, PHASH_SAMPLE_SIZE, {
      fit: 'fill',
      kernel: 'lanczos3',
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels;
  if (info.width !== PHASH_SAMPLE_SIZE || info.height !== PHASH_SAMPLE_SIZE) {
    throw new Error(
      `Expected ${PHASH_SAMPLE_SIZE}x${PHASH_SAMPLE_SIZE} raw buffer for pHash, received ${info.width}x${info.height}`,
    );
  }

  // Row-wise 1D DCT for the top 8 horizontal frequencies across all 32 rows.
  const intermediate = new Float64Array(PHASH_SAMPLE_SIZE * PHASH_LOW_FREQ_SIZE);
  for (let y = 0; y < PHASH_SAMPLE_SIZE; y += 1) {
    const rowPixelOffset = y * PHASH_SAMPLE_SIZE * channels;
    const outRowOffset = y * PHASH_LOW_FREQ_SIZE;
    for (let u = 0; u < PHASH_LOW_FREQ_SIZE; u += 1) {
      const cosRow = COS_TABLE[u]!;
      let sum = 0;
      for (let x = 0; x < PHASH_SAMPLE_SIZE; x += 1) {
        sum += (data[rowPixelOffset + x * channels] ?? 0) * (cosRow[x] ?? 0);
      }
      const alphaU = u === 0 ? ALPHA_0 : ALPHA_K;
      intermediate[outRowOffset + u] = alphaU * sum;
    }
  }

  // Column-wise 1D DCT to produce the 8x8 low-frequency coefficients.
  const coeffs = new Float64Array(PHASH_LOW_FREQ_SIZE * PHASH_LOW_FREQ_SIZE);
  const acCoeffs: number[] = [];
  for (let v = 0; v < PHASH_LOW_FREQ_SIZE; v += 1) {
    const cosCol = COS_TABLE[v]!;
    const alphaV = v === 0 ? ALPHA_0 : ALPHA_K;
    for (let u = 0; u < PHASH_LOW_FREQ_SIZE; u += 1) {
      let sum = 0;
      for (let y = 0; y < PHASH_SAMPLE_SIZE; y += 1) {
        sum += (intermediate[y * PHASH_LOW_FREQ_SIZE + u] ?? 0) * (cosCol[y] ?? 0);
      }
      const value = alphaV * sum;
      const idx = v * PHASH_LOW_FREQ_SIZE + u;
      coeffs[idx] = value;
      if (idx !== 0) {
        acCoeffs.push(value);
      }
    }
  }

  const median = computeMedian(acCoeffs);

  // Bit 63 (index 0, DC term) stays 0 for exposure/brightness invariance;
  // indices 1..63 record whether each AC coefficient exceeds the AC median.
  let hash = 0n;
  for (let i = 1; i < PHASH_LOW_FREQ_SIZE * PHASH_LOW_FREQ_SIZE; i += 1) {
    if ((coeffs[i] ?? 0) > median) {
      hash |= 1n << BigInt(63 - i);
    }
  }

  return hash.toString(16).padStart(16, '0');
}

/**
 * Parses and validates a 16-character hexadecimal 64-bit pHash string into a `bigint`.
 */
export function phashHexToBigInt(hex: string): bigint {
  const normalized = hex.trim();
  if (!PHASH_HEX_RE.test(normalized)) {
    throw new Error(`Invalid 64-bit pHash hex string: "${hex}" (expected 16 hex characters)`);
  }
  return BigInt(`0x${normalized}`);
}

/**
 * Splits a 16-character hexadecimal 64-bit pHash into the four signed 16-bit
 * band integers (`phash_band0..3`) compatible with `@sellox/db` and Postgres `SMALLINT`.
 */
export function splitPhashHexSignedBands(hex: string): readonly [number, number, number, number] {
  return splitPhashSignedBands(phashHexToBigInt(hex));
}

/**
 * Computes the bitwise Hamming distance (0..64) between two 16-character hex 64-bit pHashes.
 */
export function hammingDistanceHex(a: string, b: string): number {
  let xor = phashHexToBigInt(a) ^ phashHexToBigInt(b);
  let distance = 0;
  while (xor > 0n) {
    xor &= xor - 1n;
    distance += 1;
  }
  return distance;
}
