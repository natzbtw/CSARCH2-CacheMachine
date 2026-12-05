/**
 * Machine 8 Cache Memory Simulation Engine
 * Compares Direct Mapped (DM) vs. Fully Associative (FA) + MRU.
 *
 * Specifications:
 * - Main Memory Size: Fixed at 1024 blocks (indices 0..1023)
 * - Block Size: Parameterized, power of 2, minimum 2 words
 * - Number of Cache Blocks (n): Parameterized, power of 2, minimum 4 blocks
 * - Read Policy: Non-load-through or Load-through
 */

export const MAIN_MEMORY_BLOCKS = 1024;

export type ReadPolicy = "non-load-through" | "load-through";
export type CacheOrg = "dm" | "fa-mru";

export interface SimulationConfig {
  blockSize: number; // words per block (power of 2, >= 2)
  cacheBlocks: number; // number of cache blocks n (power of 2, >= 4)
  readPolicy: ReadPolicy;
  cacheAccessTime: number; // ns (default: 1)
  memoryAccessTime: number; // ns (default: 10)
}

export interface CacheSlotState {
  slot: number;
  valid: boolean;
  block: number | null;
  lastUsedStep: number; // -1 if never used
  isMru: boolean; // meaningful for FA + MRU
}

export interface CacheStats {
  totalAccesses: number;
  hits: number;
  misses: number;
  hitRate: number; // 0..100 percentage
  missRate: number; // 0..100 percentage
  amat: number; // Average Memory Access Time (ns)
  totalAccessTime: number; // Total Memory Access Time (ns)
}

export interface StepResult {
  step: number; // 1-indexed access number
  accessedBlock: number;
  outcome: "HIT" | "MISS";
  targetSlot: number;
  evictedBlock: number | null;
  accessTime: number; // time incurred by this single access (ns)
  slots: CacheSlotState[]; // snapshot of all cache slots after this step
  stats: CacheStats; // cumulative stats up to and including this step
}

export interface SingleSimulationTrace {
  org: CacheOrg;
  config: SimulationConfig;
  initialSlots: CacheSlotState[];
  steps: StepResult[];
  finalStats: CacheStats;
}

export interface CombinedSimulationResult {
  config: SimulationConfig;
  sequence: number[];
  dm: SingleSimulationTrace;
  faMru: SingleSimulationTrace;
}

/**
 * Check if a number is a positive power of 2.
 */
export function isPowerOfTwo(value: number): boolean {
  return Number.isInteger(value) && value > 0 && (value & (value - 1)) === 0;
}

/**
 * Compute miss penalty (M) based on Read Policy:
 * - Non-load-through: T_cache + (B * T_mem) + T_cache
 * - Load-through:     T_cache + T_mem
 */
export function getMissPenalty(config: SimulationConfig): number {
  const { cacheAccessTime, memoryAccessTime, blockSize, readPolicy } = config;
  if (readPolicy === "load-through") {
    return cacheAccessTime + memoryAccessTime;
  }
  return cacheAccessTime + blockSize * memoryAccessTime + cacheAccessTime;
}

/**
 * Compute single-access latency for a hit or miss based on Read Policy.
 */
export function getAccessLatency(
  outcome: "HIT" | "MISS",
  config: SimulationConfig,
): number {
  if (outcome === "HIT") {
    return config.cacheAccessTime;
  }
  return getMissPenalty(config);
}

export function createEmptySlots(cacheBlocks: number): CacheSlotState[] {
  return Array.from({ length: cacheBlocks }, (_, idx) => ({
    slot: idx,
    valid: false,
    block: null,
    lastUsedStep: -1,
    isMru: false,
  }));
}

export function createEmptyStats(): CacheStats {
  return {
    totalAccesses: 0,
    hits: 0,
    misses: 0,
    hitRate: 0,
    missRate: 0,
    amat: 0,
    totalAccessTime: 0,
  };
}

function cloneSlots(slots: CacheSlotState[]): CacheSlotState[] {
  return slots.map((s) => ({ ...s }));
}

function computeStats(
  hits: number,
  misses: number,
  config: SimulationConfig,
): CacheStats {
  const totalAccesses = hits + misses;
  if (totalAccesses === 0) {
    return createEmptyStats();
  }

  const { cacheAccessTime, memoryAccessTime, blockSize, readPolicy } = config;
  const hitFraction = hits / totalAccesses;
  const missPenalty = getMissPenalty(config);

  // Average Memory Access Time: T_avg = h * C + (1 - h) * M
  const amat = hitFraction * cacheAccessTime + (1 - hitFraction) * missPenalty;

  // Total Memory Access Time (block-word formula from CSARCH2 lecture slides):
  // - Non-load-through: hits * B * C + misses * B * (T_mem + C) + misses * C
  // - Load-through:     hits * B * C + misses * B * T_mem + misses * C
  const totalAccessTime =
    readPolicy === "load-through"
      ? hits * blockSize * cacheAccessTime +
        misses * blockSize * memoryAccessTime +
        misses * cacheAccessTime
      : hits * blockSize * cacheAccessTime +
        misses * blockSize * (memoryAccessTime + cacheAccessTime) +
        misses * cacheAccessTime;

  return {
    totalAccesses,
    hits,
    misses,
    hitRate: hitFraction * 100,
    missRate: (misses / totalAccesses) * 100,
    amat,
    totalAccessTime,
  };
}

/**
 * Simulate Direct Mapped (DM) cache.
 * Memory block B maps strictly to cache slot (B mod n).
 */
export function simulateDirectMapped(
  sequence: number[],
  config: SimulationConfig,
): SingleSimulationTrace {
  const slots = createEmptySlots(config.cacheBlocks);
  const initialSlots = cloneSlots(slots);
  const steps: StepResult[] = [];

  let hits = 0;
  let misses = 0;

  for (let i = 0; i < sequence.length; i++) {
    const stepNum = i + 1;
    const blockNum = sequence[i];
    const targetSlot = blockNum % config.cacheBlocks;
    const slot = slots[targetSlot];

    let outcome: "HIT" | "MISS";
    let evictedBlock: number | null = null;

    if (slot.valid && slot.block === blockNum) {
      outcome = "HIT";
      hits++;
      slot.lastUsedStep = stepNum;
    } else {
      outcome = "MISS";
      misses++;
      if (slot.valid && slot.block !== null) {
        evictedBlock = slot.block;
      }
      slot.valid = true;
      slot.block = blockNum;
      slot.lastUsedStep = stepNum;
    }

    const accessTime = getAccessLatency(outcome, config);
    const stats = computeStats(hits, misses, config);

    steps.push({
      step: stepNum,
      accessedBlock: blockNum,
      outcome,
      targetSlot,
      evictedBlock,
      accessTime,
      slots: cloneSlots(slots),
      stats,
    });
  }

  return {
    org: "dm",
    config,
    initialSlots,
    steps,
    finalStats: computeStats(hits, misses, config),
  };
}

/**
 * Simulate Fully Associative (FA) cache with Most Recently Used (MRU) replacement.
 * - Any block can be placed in any empty slot.
 * - On a miss when full, evict the slot with the largest `lastUsedStep` (MRU).
 */
export function simulateFullyAssociativeMru(
  sequence: number[],
  config: SimulationConfig,
): SingleSimulationTrace {
  const slots = createEmptySlots(config.cacheBlocks);
  const initialSlots = cloneSlots(slots);
  const steps: StepResult[] = [];

  let hits = 0;
  let misses = 0;

  for (let i = 0; i < sequence.length; i++) {
    const stepNum = i + 1;
    const blockNum = sequence[i];

    // Check for a hit across all cache slots
    const hitIndex = slots.findIndex((s) => s.valid && s.block === blockNum);

    let outcome: "HIT" | "MISS";
    let targetSlot: number;
    let evictedBlock: number | null = null;

    if (hitIndex !== -1) {
      outcome = "HIT";
      hits++;
      targetSlot = hitIndex;
      slots[targetSlot].lastUsedStep = stepNum;
    } else {
      outcome = "MISS";
      misses++;

      // First look for an empty slot
      const emptyIndex = slots.findIndex((s) => !s.valid);
      if (emptyIndex !== -1) {
        targetSlot = emptyIndex;
      } else {
        // Cache is full: find the Most Recently Used (highest lastUsedStep) slot
        let mruIndex = 0;
        for (let j = 1; j < slots.length; j++) {
          if (slots[j].lastUsedStep > slots[mruIndex].lastUsedStep) {
            mruIndex = j;
          }
        }
        targetSlot = mruIndex;
        evictedBlock = slots[targetSlot].block;
      }

      slots[targetSlot].valid = true;
      slots[targetSlot].block = blockNum;
      slots[targetSlot].lastUsedStep = stepNum;
    }

    // Update isMru flag so UI can clearly indicate the current MRU slot
    for (let j = 0; j < slots.length; j++) {
      slots[j].isMru = j === targetSlot;
    }

    const accessTime = getAccessLatency(outcome, config);
    const stats = computeStats(hits, misses, config);

    steps.push({
      step: stepNum,
      accessedBlock: blockNum,
      outcome,
      targetSlot,
      evictedBlock,
      accessTime,
      slots: cloneSlots(slots),
      stats,
    });
  }

  return {
    org: "fa-mru",
    config,
    initialSlots,
    steps,
    finalStats: computeStats(hits, misses, config),
  };
}

/**
 * Run both Direct Mapped and Fully Associative + MRU on the same sequence and config.
 */
export function runMachine8Simulation(
  sequence: number[],
  config: SimulationConfig,
): CombinedSimulationResult {
  return {
    config,
    sequence,
    dm: simulateDirectMapped(sequence, config),
    faMru: simulateFullyAssociativeMru(sequence, config),
  };
}

/**
 * Format a single trace line for text display or .txt export.
 */
export function formatStepDetail(step: StepResult, org: CacheOrg): string {
  const parts: string[] = [`slot ${step.targetSlot}`];
  if (step.evictedBlock !== null) {
    // MRU is named only when it actually chose the victim (FA, cache full)
    parts.push(
      org === "fa-mru"
        ? `evict ${step.evictedBlock} (MRU)`
        : `evict ${step.evictedBlock}`,
    );
  }
  return `${step.outcome.padEnd(4)} (${parts.join(", ")})`;
}

/**
 * Generate a plain-text report of the trace log and summary stats for Copy / Export .txt.
 */
export function buildPlainTextLog(
  result: CombinedSimulationResult,
  filter: "all" | "dm" | "fa-mru",
  upToStep: number,
): string {
  const { config, dm, faMru } = result;
  const lines: string[] = [
    "Cache Memory Simulator - Direct Mapped vs. Fully Associative + MRU",
    `Parameters: Block Size = ${config.blockSize} words | Cache Blocks (n) = ${config.cacheBlocks} | Main Memory = ${MAIN_MEMORY_BLOCKS} blocks | Read Policy = ${config.readPolicy}`,
    `Timing: Cache Access = ${config.cacheAccessTime} ns | Memory Access = ${config.memoryAccessTime} ns | Miss Penalty = ${getMissPenalty(config)} ns`,
    `Showing steps 1..${upToStep} of ${result.sequence.length}`,
    "-".repeat(86),
  ];

  const count = Math.min(upToStep, result.sequence.length);
  for (let i = 0; i < count; i++) {
    const stepNum = String(i + 1).padStart(2, "0");
    const blockStr = `Block ${String(result.sequence[i]).padStart(4)}`;
    const dmStep = dm.steps[i];
    const faStep = faMru.steps[i];

    if (filter === "dm") {
      lines.push(
        `${stepNum}  ${blockStr}   DM: ${formatStepDetail(dmStep, "dm")}`,
      );
    } else if (filter === "fa-mru") {
      lines.push(
        `${stepNum}  ${blockStr}   FA+MRU: ${formatStepDetail(faStep, "fa-mru")}`,
      );
    } else {
      lines.push(
        `${stepNum}  ${blockStr}   DM: ${formatStepDetail(dmStep, "dm").padEnd(26)}   FA+MRU: ${formatStepDetail(faStep, "fa-mru")}`,
      );
    }
  }

  if (count > 0) {
    lines.push("-".repeat(86));
    const dmStats = dm.steps[count - 1].stats;
    const faStats = faMru.steps[count - 1].stats;
    if (filter === "all" || filter === "dm") {
      lines.push(
        `DM Summary     -> Accesses: ${dmStats.totalAccesses} | Hits: ${dmStats.hits} | Misses: ${dmStats.misses} | Hit Rate: ${dmStats.hitRate.toFixed(1)}% | Miss Rate: ${dmStats.missRate.toFixed(1)}% | AMAT: ${dmStats.amat.toFixed(2)} ns | Total: ${dmStats.totalAccessTime.toFixed(1)} ns`,
      );
    }
    if (filter === "all" || filter === "fa-mru") {
      lines.push(
        `FA+MRU Summary -> Accesses: ${faStats.totalAccesses} | Hits: ${faStats.hits} | Misses: ${faStats.misses} | Hit Rate: ${faStats.hitRate.toFixed(1)}% | Miss Rate: ${faStats.missRate.toFixed(1)}% | AMAT: ${faStats.amat.toFixed(2)} ns | Total: ${faStats.totalAccessTime.toFixed(1)} ns`,
      );
    }
  }

  return lines.join("\n");
}
