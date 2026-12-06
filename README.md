# Cache Memory Simulator: Machine 8

**Direct Mapped versus Fully Associative with Most Recently Used replacement**

Course: CSARCH | Group: 8 | Section: S40A
Members: Barras, Pacomio, Punzalan, See, Sy


## 1. Overview

This is a web-based cache memory simulator. It runs the same access sequence on a Direct Mapped cache and on a Fully Associative cache that uses Most Recently Used replacement, then compares the two.

All results in this document use block size 16 words, 16 cache blocks and 1024 main memory blocks.

**Run it:** <https://csarch2-cachemachine.vercel.app/>

**Demo video:** [YouTube link]

## 2. System Specifications

### 2.1. Parameters

| Parameter | Value |
|---|---|
| Block size | Chosen by the user. Minimum 2 words, power of 2 |
| Number of cache blocks (n) | Chosen by the user. Minimum 4, power of 2 |
| Main memory size | Fixed at 1024 blocks |
| Read policy | Non-load-through or load-through |
| Cache access time | 1 ns |
| Memory access time | 10 ns per word |
| Write operations | Not simulated (reads only) |

The block size and the number of cache blocks are chosen from dropdown lists that only offer powers of 2, so invalid values cannot be entered.

### 2.2. Cache logic

**Direct Mapped**
- Each block goes to one fixed slot: slot = block number modulo n.
- No replacement algorithm is needed. A miss on an occupied slot evicts the block already there.

**Fully Associative with Most Recently Used replacement**
- A block can go in any slot.
- Empty slots fill from left to right (slot 0, 1, 2, and so on).
- Each slot keeps an age, which is the step number of its last access. Hits update the age too.
- When the cache is full and a miss occurs, the slot with the highest age (the most recently used block) is evicted.

Tags are stored as block numbers, not full addresses.

### 2.3. Timing formulas

B is the block size in words, C is the cache access time (1 ns) and M is the memory access time (10 ns per word).

| Item | Non-load-through | Load-through |
|---|---|---|
| Miss penalty | C + (B × M) + C = 162 ns for B = 16 | C + M = 11 ns |
| Average memory access time | hit rate × C + (1 − hit rate) × miss penalty | same formula, with the load-through miss penalty |
| Total access time | hits × B × C + misses × B × (C + M) + misses × C | hits × B × C + misses × (B × M + C) |

- **Non-load-through:** On a cache miss, the entire block is first transferred into the cache, after which the requested word is read from the cache.
- **Load-through:** On a cache miss, the requested word is forwarded to the processor while the remainder of the block is still being loaded into the cache.
- **Source:** The non-load-through formulas follow the worked examples presented in the course lectures. For the Replacement Algorithm lecture, the program yields a total access time of 213 ns for the Direct Mapped example and 192 ns for the Fully Associative example.
- **Assumption for load-through:** The lecture specifies a miss penalty of 11 ns for a block size of 4 words but provides no total-time example. This project therefore assumes that the miss penalty remains 11 ns regardless of block size, and that the total access time is computed using the non-load-through formula, excluding the final cache read of each word. *(To be confirmed with the instructor.)*
- **Relationship between total time and average access time:** The average access time is computed from the miss penalty, whereas the total access time follows the lecture's per-word accounting, which counts every word in the block. Consequently, the total access time divided by the number of accesses does not equal the average access time.

## 3. Features

- **Visual snapshot of the cache**: valid bit, tag and data words, plus an age column for the Fully Associative cache
- **Toggle between a step-by-step animated trace and the final snapshot**
- **Text trace log**, always shown in both modes
- **Seven statistics**: total memory accesses, cache hits, cache misses, hit rate, miss rate, average memory access time and total memory access time
- **Export of the trace log to a text file**
- **Side-by-side mode** that runs both caches on the same sequence

## 4. Test Cases

Let n be the number of cache blocks.

| Test | Definition | Example for n = 4 |
|---|---|---|
| Sequential | Blocks 0 to 2n − 1, repeated twice (4n accesses) | 0-7, 0-7 |
| Mid-repeat | 0 to n − 1, then 0 to 2n − 1 twice, then the whole pattern reversed (10n accesses) | 0-3, 0-7, 0-7, 3-0, 7-0, 7-0 |
| Random | 64 random block accesses between 0 and 1023 | |
| Custom | Extra feature for the Web GUI, where we let the the use choose its set of input |

For n = 16, the sequential test has 64 accesses and the mid-repeat test has 160.

## 5. Results (block size 16, 16 cache blocks) [will fill it up and audit more]

Hits and misses are the same under both read policies. Only the timing changes.

### 4.1. Non-load-through 

| Test | Metric | Direct Mapped | Fully Associative |
|---|---|---|---|
| Sequential (64 accesses) | Hits / misses | 0 / 64 | 16 / 48 |
| | Hit rate / miss rate | 0.0% / 100.0% | 25.0% / 75.0% |
| | Average memory access time | 162.00 ns | 121.75 ns |
| | Total access time | 11,328 ns | 8,752 ns |
| Mid-repeat (160 accesses) | Hits / misses | 16 / 144 | 77 / 83 |
| | Hit rate / miss rate | 10.0% / 90.0% | 48.1% / 51.9% |
| | Average memory access time | 145.90 ns | 84.52 ns |
| | Total access time | 25,744 ns | 15,923 ns |
| Random (64 accesses) | Hits / misses | 1 / 63 | 3 / 61 |
| | Hit rate / miss rate | 1.6% / 98.4% | 4.7% / 95.3% |
| | Average memory access time | 159.48 ns | 154.45 ns |
| | Total access time | 11,167 ns | 10,845 ns |

### 4.2. Load-through

| Test | Metric | Direct Mapped | Fully Associative |
|---|---|---|---|
| Sequential (64 accesses) | Hits / misses | 0 / 64 | 16 / 48 |
| | Hit rate / miss rate | 0.0% / 100.0% | 25.0% / 75.0% |
| | Average memory access time | 11.00 ns | 8.50 ns |
| | Total access time | [verify: 10,304 ns] | [verify: 7,984 ns] |
| Mid-repeat (160 accesses) | Hits / misses | 16 / 144 | 77 / 83 |
| | Hit rate / miss rate | 10.0% / 90.0% | 48.1% / 51.9% |
| | Average memory access time | 10.00 ns | 6.19 ns |
| | Total access time | [verify: 23,440 ns] | [verify: 14,595 ns] |
| Random (64 accesses) | Hits / misses | 1 / 63 | 3 / 61 |
| | Hit rate / miss rate | 1.6% / 98.4% | 4.7% / 95.3% |
| | Average memory access time | 10.84 ns | 10.53 ns |
| | Total access time | 10,159 ns | 9,869 ns |

### 4.3. Random test: runs vary

The random numbers above come from one run, which used this exact sequence of 64 blocks (both read policies used the same sequence):

```
945,184,58,99,421,737,656,182,526,178,500,370,67,46,190,517,678,574,637,328,33,916,688,697,184,364,570,367,543,46,688,867,486,611,806,355,706,539,581,491,155,218,636,598,838,468,916,815,598,45,887,988,518,543,262,387,255,492,84,653,678,457,212,892
```

Seven blocks appear twice (184, 46, 688, 916, 598, 543 and 678). The Direct Mapped cache hits only on block 688. The Fully Associative cache hits on blocks 184, 46 and 543. Each new run gives different numbers. 

## 6. Analysis

### 6.1. Sequential test

- [will fill it up]

  
### 6.2. Mid-repeat test

- [will fill it up]

### 6.3. Random test

- [will fill it up]

  
### 6.4. Read policy

- [will fill it up]

### 6.5. Comparison [will fill it up]

| Sequence Type | Performed Best |
|---|---|
| Sequential | Fully Associative, because Most Recently Used replacement keeps the early blocks for the second pass |
| Mid-repeat | Fully Associative, with 77 hits against 16 |
| Random test | Roughly equal. The winner changes from run to run |
| Overall | Whether the sequence reuses blocks. The Direct Mapped cache loses to slot conflicts. Most Recently Used replacement only helps when old blocks come back |

## 7. Validation and Testing

- **Input handling:** block size and cache block count are chosen from dropdown lists of powers of 2, with the minimums from the specification. Main memory is fixed at 1024 blocks.
- **Test case generators:** for 16 cache blocks, the sequential generator produces 64 accesses (blocks 0 to 31, twice), the mid-repeat generator produces 160 accesses, and the random generator produces 64 blocks between 0 and 1023.
- **Manual verification:** the traces for the sequential, mid-repeat and random tests were checked manually for 16 cache blocks and block size 16 under non-load-through and load-through. 
- **Consistency checks:** in every run, hits plus misses equal the total accesses, and the text log has one line per access.

## 8. Screenshots

All screenshots use block size 16 and 16 cache blocks unless stated. 

### 8.1. Inputs

| Screenshot | What it shows |
|---|---|
| [to put] | Input panel: block size, number of cache blocks, main memory fixed at 1024 blocks, and read policy |
| [to put] | Dropdowns that only offer powers of 2, with the specified minimums |
| [to put] | Edge case: block size 2 and 4 cache blocks, sequential test |

### 8.2. Test cases, non-load-through

| Screenshot | What it shows |
|---|---|
| [to put] | Sequential test: final snapshot of both caches and the statistics |
| [to put] | Mid-repeat test: final snapshot of both caches and the statistics |
| [to put] | Random test: final snapshot of both caches and the statistics |

### 8.3. Test cases, load-through

| Screenshot | What it shows |
|---|---|
| [to put] | Sequential test: statistics |
| [to put] | Mid-repeat test: statistics |
| [to put] | Random test: statistics |

### 8.4. Features

| Screenshot | What it shows |
|---|---|
| [to put] | One frame of the step-by-step animated trace |
| [to put] | Text trace log, shown together with the final snapshot |
| [to put] | Fully Associative snapshot with the age column for Most Recently Used replacement |
| [to put] | Side-by-side comparison of both caches on the same sequence |
| [to put] | Exported trace log file |

## 9. Limitations

- Reads only. Writes are not simulated.
- Random test results vary per run.
- Tags are stored as block numbers, not full addresses.

## 10. Project Structure

```
CSARCH2-CacheMachine/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig*.json
├── public/
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── App.css
    ├── index.css
    ├── assets/
    ├── simulation/
    │   ├── cacheEngine.ts    # DM and FA+MRU logic
    │   ├── testCases.ts      # test sequences + input validation
    │   └── explain.ts        # step explanations
    └── components/
        ├── HeaderBar.tsx
        ├── ConfigSidebar.tsx
        ├── CachePanel.tsx
        ├── PlaybackBar.tsx
        ├── TraceLogPanel.tsx
        ├── SolutionStrip.tsx
        └── Icon.tsx
```
