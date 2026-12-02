import { MAIN_MEMORY_BLOCKS } from './cacheEngine';

export type TestCaseType = 'sequential' | 'mid-repeat' | 'random' | 'custom';

/**
 * Test Case A: Sequential sequence
 * Access up to 2n cache blocks (0 .. 2n - 1). Repeat the sequence two times.
 * Example (n = 4): 0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7
 */
export function generateSequentialSequence(cacheBlocks: number): number[] {
  const limit = Math.min(2 * cacheBlocks, MAIN_MEMORY_BLOCKS);
  const singlePass = Array.from({ length: limit }, (_, i) => i);
  return [...singlePass, ...singlePass];
}

/**
 * Test Case B: Mid-repeat blocks
 * Start at block 0 to n-1, then repeat the sequence up to 2n-1 twice.
 * Afterward, reverse the sequence pattern.
 * Example (n = 4):
 *   0,1,2,3, 0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7,
 *   3,2,1,0, 7,6,5,4,3,2,1,0, 7,6,5,4,3,2,1,0
 */
export function generateMidRepeatSequence(cacheBlocks: number): number[] {
  const n = Math.min(cacheBlocks, MAIN_MEMORY_BLOCKS);
  const twoN = Math.min(2 * cacheBlocks, MAIN_MEMORY_BLOCKS);

  const firstHalf = Array.from({ length: n }, (_, i) => i);
  const fullPass = Array.from({ length: twoN }, (_, i) => i);

  const revFirstHalf = [...firstHalf].reverse();
  const revFullPass = [...fullPass].reverse();

  return [
    ...firstHalf,
    ...fullPass,
    ...fullPass,
    ...revFirstHalf,
    ...revFullPass,
    ...revFullPass,
  ];
}

/**
 * Test Case C: Random sequence
 * Generate a random sequence of 64 block accesses within 0 to 1023.
 */
export function generateRandomSequence(length = 64): number[] {
  return Array.from({ length }, () =>
    Math.floor(Math.random() * MAIN_MEMORY_BLOCKS)
  );
}

export interface ParsedSequenceResult {
  sequence: number[];
  error: string | null;
}

/**
 * Parse and validate a user-supplied custom block sequence.
 * Accepts comma, whitespace, or newline separated integers in [0, 1023].
 */
export function parseCustomSequence(raw: string): ParsedSequenceResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { sequence: [], error: 'Enter at least one block index (0–1023).' };
  }

  const tokens = trimmed.split(/[\s,]+/).filter(Boolean);
  const sequence: number[] = [];

  for (const token of tokens) {
    if (!/^-?\d+$/.test(token)) {
      return {
        sequence: [],
        error: `Invalid value "${token}". Only integers between 0 and ${MAIN_MEMORY_BLOCKS - 1} are allowed.`,
      };
    }
    const num = Number.parseInt(token, 10);
    if (num < 0 || num >= MAIN_MEMORY_BLOCKS) {
      return {
        sequence: [],
        error: `Block index ${num} is out of bounds (must be 0–${MAIN_MEMORY_BLOCKS - 1}).`,
      };
    }
    sequence.push(num);
  }

  return { sequence, error: null };
}
