/**
 * Turns precomputed simulation steps into worked-solution lines:
 * where each block maps and the one-line reason each organization
 * hit or missed. Pure functions over engine data.
 */
import {
  getMissPenalty,
  type CacheSlotState,
  type CacheStats,
  type SimulationConfig,
  type StepResult,
} from './cacheEngine';

export type SegKind =
  | 'block'
  | 'slot'
  | 'hit'
  | 'miss'
  | 'circle'
  | 'muted'
  | 'sep'; // clause separator: the only place a worked line may wrap

export interface Seg {
  text: string;
  kind?: SegKind;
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
  const block = step.accessedBlock;
  const slot = before[step.targetSlot];
  const segs: Seg[] = [
    { text: `${block} mod ${n} = ` },
    { text: String(step.targetSlot), kind: 'slot' },
    { text: ` → slot ${step.targetSlot} ` },
  ];

  if (step.outcome === 'HIT') {
    segs.push(
      { text: 'holds block ' },
      { text: String(block), kind: 'block' },
      { text: ' ' },
      { text: `= ${block}`, kind: 'circle' },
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
      { text: `load block ${block}` },
    );
    return segs;
  }

  segs.push(
    { text: 'holds block ' },
    { text: String(slot.block), kind: 'block' },
    { text: ' ' },
    { text: `≠ ${block}`, kind: 'circle' },
    { text: ' → ' },
    { text: 'MISS', kind: 'miss' },
    { text: ' · ', kind: 'sep' },
    { text: `evict ${slot.block}, load ${block}` },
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
  const search: Seg[] = [
    { text: `search all ${n} slots for block ` },
    { text: String(block), kind: 'block' },
    { text: ' → ' },
  ];

  if (step.outcome === 'HIT') {
    return [
      ...search,
      { text: `found in slot ${step.targetSlot}`, kind: 'circle' },
      { text: ' → ' },
      { text: 'HIT', kind: 'hit' },
    ];
  }

  const segs: Seg[] = [
    ...search,
    { text: 'not found', kind: 'circle' },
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
      text: `age ${victim.lastUsedStep - 1}, the highest of all slots`,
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

/** AMAT as its own derivation: h×C + (1 - h)×M = T_avg. */
export function amatDerivation(
  stats: CacheStats,
  config: SimulationConfig,
): string {
  const c = config.cacheAccessTime;
  const m = getMissPenalty(config);
  if (stats.totalAccesses === 0) return `h×${c} + (1−h)×${m} ns`;
  const h = stats.hits / stats.totalAccesses;
  const missFrac = stats.misses / stats.totalAccesses;
  return `${h.toFixed(2)}×${c} + ${missFrac.toFixed(2)}×${m} = ${stats.amat.toFixed(2)} ns`;
}

export function formatNs(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)} ns`;
}
