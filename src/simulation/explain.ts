/**
 * Turns precomputed simulation steps into worked-solution lines:
 * the address split (tag | index | word) and the one-line reason
 * each organization hit or missed. Pure functions over engine data.
 */
import {
  MAIN_MEMORY_BLOCKS,
  type CacheSlotState,
  type CacheStats,
  type SimulationConfig,
  type StepResult,
} from './cacheEngine';

export type SegKind =
  | 'tag'
  | 'index'
  | 'hit'
  | 'miss'
  | 'circle'
  | 'muted'
  | 'sep'; // clause separator: the only place a worked line may wrap

export interface Seg {
  text: string;
  kind?: SegKind;
}

export const BLOCK_ADDRESS_BITS = Math.log2(MAIN_MEMORY_BLOCKS);

export function log2(value: number): number {
  return Math.round(Math.log2(value));
}

export interface AddressFields {
  bits: string; // block address in binary, BLOCK_ADDRESS_BITS long
  indexBits: number; // DM index width = log2(n)
  tagBits: number; // DM tag width = 10 - log2(n)
  wordBits: number; // log2(block size)
  dmTag: number;
  dmIndex: number;
}

export function addressFields(
  block: number,
  config: SimulationConfig,
): AddressFields {
  const indexBits = log2(config.cacheBlocks);
  return {
    bits: block.toString(2).padStart(BLOCK_ADDRESS_BITS, '0'),
    indexBits,
    tagBits: BLOCK_ADDRESS_BITS - indexBits,
    wordBits: log2(config.blockSize),
    dmTag: Math.floor(block / config.cacheBlocks),
    dmIndex: block % config.cacheBlocks,
  };
}

/** The DM tag stored for a block, as the hardware would hold it. */
export function dmTagOf(block: number, cacheBlocks: number): number {
  return Math.floor(block / cacheBlocks);
}

/** Slots as they stood before step `stepIndex` (0-based) ran. */
export function slotsBefore(
  steps: StepResult[],
  initialSlots: CacheSlotState[],
  stepIndex: number,
): CacheSlotState[] {
  return stepIndex === 0 ? initialSlots : steps[stepIndex - 1].slots;
}

export function explainDirectMapped(
  step: StepResult,
  before: CacheSlotState[],
  config: SimulationConfig,
): Seg[] {
  const n = config.cacheBlocks;
  const tag = dmTagOf(step.accessedBlock, n);
  const slot = before[step.targetSlot];
  const segs: Seg[] = [
    { text: 'index ' },
    { text: String(step.targetSlot), kind: 'index' },
    { text: ` → slot ${step.targetSlot}: ` },
  ];

  if (step.outcome === 'HIT') {
    segs.push(
      { text: 'stored tag ' },
      { text: String(tag), kind: 'tag' },
      { text: ' ' },
      { text: `= tag ${tag}`, kind: 'circle' },
      { text: ' → ' },
      { text: 'HIT', kind: 'hit' },
    );
    return segs;
  }

  if (!slot.valid || slot.block === null) {
    segs.push(
      { text: 'empty, V = 0', kind: 'circle' },
      { text: ' → ' },
      { text: 'MISS', kind: 'miss' },
      { text: ' · ', kind: 'sep' },
      { text: `load block ${step.accessedBlock}` },
    );
    return segs;
  }

  const storedTag = dmTagOf(slot.block, n);
  segs.push(
    { text: 'stored tag ' },
    { text: String(storedTag), kind: 'tag' },
    { text: ` (block ${slot.block}) `, kind: 'muted' },
    { text: `≠ tag ${tag}`, kind: 'circle' },
    { text: ' → ' },
    { text: 'MISS', kind: 'miss' },
    { text: ' · ', kind: 'sep' },
    { text: `evict ${slot.block}, load ${step.accessedBlock}` },
  );
  return segs;
}

export function explainFullyAssociative(
  step: StepResult,
  before: CacheSlotState[],
  config: SimulationConfig,
): Seg[] {
  const n = config.cacheBlocks;
  const block = step.accessedBlock;

  if (step.outcome === 'HIT') {
    return [
      { text: 'compare tag ' },
      { text: String(block), kind: 'tag' },
      { text: ` with all ${n} slots → ` },
      { text: `match in slot ${step.targetSlot}`, kind: 'circle' },
      { text: ' → ' },
      { text: 'HIT', kind: 'hit' },
    ];
  }

  const segs: Seg[] = [
    { text: 'compare tag ' },
    { text: String(block), kind: 'tag' },
    { text: ` with all ${n} slots → ` },
    { text: 'no match', kind: 'circle' },
    { text: ' → ' },
    { text: 'MISS', kind: 'miss' },
  ];

  if (step.evictedBlock === null) {
    segs.push(
      { text: ' · ', kind: 'sep' },
      { text: `slot ${step.targetSlot} is empty, load ${block}` },
    );
    return segs;
  }

  const victim = before[step.targetSlot];
  segs.push(
    { text: ' · ', kind: 'sep' },
    { text: 'cache full → evict MRU ' },
    { text: `slot ${step.targetSlot} (block ${victim.block})`, kind: 'circle' },
    { text: ' · ', kind: 'sep' },
    {
      text: `last used at step ${victim.lastUsedStep}, the latest of all slots`,
    },
  );
  return segs;
}

/** The latency formula for one access with real numbers, e.g. "1 + 16×10 + 1 = 162 ns". */
export function costFormula(
  outcome: 'HIT' | 'MISS',
  config: SimulationConfig,
): string {
  const { cacheAccessTime: tc, memoryAccessTime: tm, blockSize } = config;
  if (outcome === 'HIT') return `${tc} ns`;
  if (config.readPolicy === 'load-through') {
    return `${tc} + ${tm} = ${tc + tm} ns`;
  }
  return `${tc} + ${blockSize}×${tm} + ${tc} = ${tc + blockSize * tm + tc} ns`;
}

/** AMAT as its own derivation, e.g. "Σ 2754 ns ÷ 17 = 162.00 ns". */
export function amatDerivation(stats: CacheStats): string {
  if (stats.totalAccesses === 0) return 'Σ 0 ns ÷ 0 accesses';
  return `Σ ${formatNs(stats.totalAccessTime)} ÷ ${stats.totalAccesses} = ${stats.amat.toFixed(2)} ns`;
}

export function formatNs(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)} ns`;
}
