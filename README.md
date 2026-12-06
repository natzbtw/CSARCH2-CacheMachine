# Cache Memory Simulator: Machine 8

**Direct Mapped versus Fully Associative with Most Recently Used replacement**

Course: CSARCH2 | Group: 8 | Section: S40A

Members: Barras, Pacomio, Punzalan, See, Sy

## 1. Overview

This is a web-based cache memory simulator. It runs the same access sequence on a Direct Mapped cache and on a Fully Associative cache that uses Most Recently Used replacement, then compares the two.

All results in this document use block size 16 words, 16 cache blocks and 1024 main memory blocks.

**Deployed Website:** <https://csarch2-cachemachine.vercel.app/>

**Demo video:** <https://youtu.be/cdCZRyJtxaA/>

## 2. System Specifications

### 2.1. Parameters

| Parameter                  | Value                                           |
| -------------------------- | ----------------------------------------------- |
| Block size                 | Chosen by the user. Minimum 2 words, power of 2 |
| Number of cache blocks (n) | Chosen by the user. Minimum 4, power of 2       |
| Main memory size           | Fixed at 1024 blocks                            |
| Read policy                | Non-load-through or load-through                |
| Cache access time          | 1 ns (default, configurable)                    |
| Memory access time         | 10 ns per word (default, configurable)          |
| Write operations           | Not simulated (reads only)                      |

The block size and the number of cache blocks are chosen from dropdown lists that only offer powers of 2, so invalid values cannot be entered.

### 2.2. Cache logic

**Direct Mapped**

- Each block goes to one fixed slot: slot = block number modulo n.
- No replacement algorithm is needed. A miss on an occupied slot evicts the block already there.

**Fully Associative with Most Recently Used replacement**

- A block can go in any slot.
- Empty slots fill from left to right (slot 0, 1, 2, and so on).
- Each slot keeps a 0-indexed age of its last access (starting at 0 for the first access). Hits update the age too.
- When the cache is full and a miss occurs, the slot with the highest age (the most recently used block) is evicted.

Tags are stored as block numbers, not full addresses.

### 2.3. Timing formulas

B is the block size in words, C is the cache access time (1 ns) and M is the memory access time (10 ns per word).

| Item                       | Non-load-through                                 | Load-through                                     |
| -------------------------- | ------------------------------------------------ | ------------------------------------------------ |
| Miss penalty               | C + (B × M) + C = 162 ns for B = 16              | C + M = 11 ns                                    |
| Average memory access time | hit rate × C + (1 − hit rate) × miss penalty     | same formula, with the load-through miss penalty |
| Total access time          | hits × B × C + misses × B × (C + M) + misses × C | hits × B × C + misses × (B × M + C)              |

- **Non-load-through:** On a cache miss, the entire block is first transferred into the cache, after which the requested word is read from the cache.
- **Load-through:** On a cache miss, the requested word is forwarded to the processor while the remainder of the block is still being loaded into the cache.
- **Source:** The non-load-through formulas follow the worked examples in the course lectures.
- **Assumption for load-through:** The lecture specifies a miss penalty of 11 ns for a block size of 4 words but provides no total-time example. This project therefore assumes that the miss penalty remains 11 ns regardless of block size, and that the total access time follows the non-load-through formula without the cache access time of each word of the block on a miss (B × C). A miss therefore counts B × M + C in the total.
- **Relationship between total time and average access time:** The average memory access time is computed from the miss penalty, whereas the total access time follows the lecture's per-word accounting, which counts every word in the block. Consequently, the total access time divided by the number of accesses does not equal the average access time.

## 3. Features

- **Visual snapshot of the cache**: slot, valid bit, block number, and step event, plus an age column for the Fully Associative cache
- **Toggle between a step-by-step animated trace and the final snapshot**
- **Text trace log**, always shown in both modes
- **Seven statistics**: total memory accesses, cache hits, cache misses, hit rate, miss rate, average memory access time and total memory access time
- **Export of the trace log to a text file**
- **Side-by-side mode** that runs both caches on the same sequence
- **Custom test case**: the user enters their own sequence of block numbers

## 4. Test Cases

Let n be the number of cache blocks.

| Test       | Definition                                                                         | Example for n = 4            |
| ---------- | ---------------------------------------------------------------------------------- | ---------------------------- |
| Sequential | Blocks 0 to 2n − 1, repeated twice (4n accesses)                                   | 0-7, 0-7                     |
| Mid-repeat | 0 to n − 1, then 0 to 2n − 1 twice, then the whole pattern reversed (10n accesses) | 0-3, 0-7, 0-7, 3-0, 7-0, 7-0 |
| Random     | 64 random block accesses between 0 and 1023                                        |                              |
| Custom     | Extra feature: the user enters their own sequence of block numbers                 | User-defined                 |

For n = 16, the sequential test has 64 accesses and the mid-repeat test has 160.

## 5. Results (block size 16, 16 cache blocks)

Hits and misses are the same under both read policies. Only the timing changes.

### 5.1. Non-load-through

| Test                      | Metric                     | Direct Mapped | Fully Associative |
| ------------------------- | -------------------------- | ------------- | ----------------- |
| Sequential (64 accesses)  | Hits / misses              | 0 / 64        | 16 / 48           |
|                           | Hit rate / miss rate       | 0.0% / 100.0% | 25.0% / 75.0%     |
|                           | Average memory access time | 162.00 ns     | 121.75 ns         |
|                           | Total access time          | 11,328 ns     | 8,752 ns          |
| Mid-repeat (160 accesses) | Hits / misses              | 16 / 144      | 77 / 83           |
|                           | Hit rate / miss rate       | 10.0% / 90.0% | 48.1% / 51.9%     |
|                           | Average memory access time | 145.90 ns     | 84.52 ns          |
|                           | Total access time          | 25,744 ns     | 15,923 ns         |
| Random (64 accesses)      | Hits / misses              | 1 / 63        | 3 / 61            |
|                           | Hit rate / miss rate       | 1.6% / 98.4%  | 4.7% / 95.3%      |
|                           | Average memory access time | 159.48 ns     | 154.45 ns         |
|                           | Total access time          | 11,167 ns     | 10,845 ns         |

### 5.2. Load-through

| Test                      | Metric                     | Direct Mapped | Fully Associative |
| ------------------------- | -------------------------- | ------------- | ----------------- |
| Sequential (64 accesses)  | Hits / misses              | 0 / 64        | 16 / 48           |
|                           | Hit rate / miss rate       | 0.0% / 100.0% | 25.0% / 75.0%     |
|                           | Average memory access time | 11.00 ns      | 8.50 ns           |
|                           | Total access time          | 10,304 ns     | 7,984 ns          |
| Mid-repeat (160 accesses) | Hits / misses              | 16 / 144      | 77 / 83           |
|                           | Hit rate / miss rate       | 10.0% / 90.0% | 48.1% / 51.9%     |
|                           | Average memory access time | 10.00 ns      | 6.19 ns           |
|                           | Total access time          | 23,440 ns     | 14,595 ns         |
| Random (64 accesses)      | Hits / misses              | 1 / 63        | 3 / 61            |
|                           | Hit rate / miss rate       | 1.6% / 98.4%  | 4.7% / 95.3%      |
|                           | Average memory access time | 10.84 ns      | 10.53 ns          |
|                           | Total access time          | 10,159 ns     | 9,869 ns          |

### 5.3. Random test: runs will vary

The random numbers above come from one run, which used this exact sequence of 64 blocks (both read policies used the same sequence):

```
945,184,58,99,421,737,656,182,526,178,500,370,67,46,190,517,678,574,637,328,33,916,688,697,184,364,570,367,543,46,688,867,486,611,806,355,706,539,581,491,155,218,636,598,838,468,916,815,598,45,887,988,518,543,262,387,255,492,84,653,678,457,212,892
```

Seven blocks appear twice (184, 46, 688, 916, 598, 543 and 678). The Direct Mapped cache hits only on block 688. The Fully Associative cache hits on blocks 184, 46 and 543. Each new run gives different numbers.

## 6. Analysis

### 6.1. Sequential test

- **Direct Mapped:**

  Block b and block b + 16 share a slot, so the second pass evicts everything the first pass loaded. After 16 compulsory (cold) misses to fill the cache, the remaining 48 accesses are all conflict misses, giving 0 hits and 64 misses.

- **Fully Associative:**

  Most Recently Used replacement evicts the newest block, so blocks 0 to 14 stay in the cache until the second pass and give 15 hits. Block 31 gives the sixteenth hit, for a hit rate of 25.0 percent.

- **Result:**

  The average memory access time falls from 162.00 ns to 121.75 ns, and the total access time falls from 11,328 ns to 8,752 ns (about 22.7 percent lower). The Fully Associative cache performed better.

### 6.2. Mid-repeat test

- **Direct Mapped:**

  The only hits (16) come from the first repeat of blocks 0 to 15. After blocks 16 to 31 arrive, the two halves keep evicting each other. Reversing the order does not help, because conflicts depend on the slot mapping, not on the order.

- **Fully Associative:**

  It gets 77 hits (48.1 percent). The oldest blocks stay in the cache and keep hitting on every pass, including the reversed ones. At step 49, block 0 returns: the Direct Mapped cache misses and the Fully Associative cache hits.

- **Limitation of Most Recently Used replacement:**

  After a streak of hits, the last block hit becomes the next victim. At step 97, the cache evicts block 0, which was hit at step 96.

- **Result:**

  The average memory access time falls from 145.90 ns to 84.52 ns, and the total access time falls from 25,744 ns to 15,923 ns (about 38.1 percent lower). The Fully Associative cache performed better.

### 6.3. Random test

- **Both caches do badly.**

  With 64 random blocks out of 1024, almost nothing is reused. Both caches miss more than 95 percent of the accesses.

- **Direct Mapped:**

  One hit, at step 31, where block 688 is still in its slot.

- **Fully Associative:**

  Three hits, at steps 25, 30 and 54 (blocks 184, 46 and 543). Most Recently Used replacement never evicts the early blocks, so a repeat of one of them is a hit. Here it happened three times, by chance.

- **Variability across random runs:**

  In two other runs we recorded, the Direct Mapped cache led by 1 hit and the two caches tied with 0 hits each. The cache that performs better changes from run to run.

- **Result:**

  In the reported run, the Fully Associative cache is ahead by 2 hits. The average memory access time is 154.45 ns against 159.48 ns, and the total access time is 10,845 ns against 11,167 ns (about 2.9 percent lower).

### 6.4. Read policy

- Load-through lowers the miss penalty from 162 ns to 11 ns, so every average memory access time falls sharply. For example, the sequential test drops from 162.00 ns to 11.00 ns for the Direct Mapped cache, and from 121.75 ns to 8.50 ns for the Fully Associative cache.
- It does not change which block is in which slot, so hits, misses and the winner stay the same.
- The total access time falls much less than the average, for example from 11,328 ns to 10,304 ns on the sequential test for the Direct Mapped cache. The total counts the transfer of every word in the block, and that part is the same under both read policies.

### 6.5. Comparison

| Test       | Non-load-through                                                       | Load-through                                                         |
| ---------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Sequential | Fully Associative (162.00 ns against 121.75 ns)                        | Fully Associative (11.00 ns against 8.50 ns)                         |
| Mid-repeat | Fully Associative (145.90 ns against 84.52 ns)                         | Fully Associative (10.00 ns against 6.19 ns)                         |
| Random     | Fully Associative in this run, by chance (159.48 ns against 154.45 ns) | Fully Associative in this run, by chance (10.84 ns against 10.53 ns) |

The values are the average memory access time for the Direct Mapped cache against the Fully Associative cache.

| Sequence type | Performed best                                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sequential    | Fully Associative, because Most Recently Used replacement keeps the early blocks for the second pass                                                                        |
| Mid-repeat    | Fully Associative, with 77 hits against 16                                                                                                                                  |
| Random        | Roughly equal. The winner changes from run to run                                                                                                                           |
| Overall       | Whether the sequence reuses blocks decides the winner. The Direct Mapped cache loses to slot conflicts. Most Recently Used replacement only helps when old blocks come back |

## 7. Validation and Testing

- **Input handling:** block size and cache block count are chosen from dropdown lists of powers of 2, with the minimums from the specification. Main memory is fixed at 1024 blocks.
- **Test case generators:** for 16 cache blocks, the sequential generator produces 64 accesses (blocks 0 to 31, twice), the mid-repeat generator produces 160 accesses, and the random generator produces 64 blocks between 0 and 1023.
- **Manual verification:** the traces for the sequential, mid-repeat and random tests were checked manually for 16 cache blocks and block size 16 under non-load-through and load-through.
- **Consistency checks:** in every run, hits plus misses equal the total accesses, and the text log has one line per access.

## 8. Screenshots

All screenshots use block size 16 and 16 cache blocks unless stated.

### 8.1. Inputs

| Screenshot                                                                                                                         | Description                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| <img width="370" height="704" alt="image" src="https://github.com/user-attachments/assets/b4cf25e5-c72c-429f-b639-73fde95ed4da" /> | Input panel: block size, number of cache blocks, main memory fixed at 1024 blocks, and read policy |
| <img width="358" height="554" alt="image" src="https://github.com/user-attachments/assets/c3253cb1-daaf-436e-9c2d-399ff097b4f8" /> | Dropdowns that only offer powers of 2, with the specified minimums                                 |

### 8.2. Test cases, non-load-through

| Screenshot                                                                                                                                                  | Description                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| <img width="2434" height="1400" alt="image" src="https://github.com/user-attachments/assets/14ff5914-c1d0-4a25-a959-9fa84c36e812" />                        | Sequential test: final snapshot of both caches and the statistics |
| <img width="2878" height="1538" alt="Screenshot 2026-12-06 170933" src="https://github.com/user-attachments/assets/5dbf68e8-52d5-4cce-81e3-e39bc6baeb6e" /> | Mid-repeat test: final snapshot of both caches and the statistics |
| <img width="2878" height="1506" alt="image" src="https://github.com/user-attachments/assets/81e970e2-564e-44d6-99c1-c77bdce24841" />                        | Random test: final snapshot of both caches and the statistics     |

### 8.3. Test cases, load-through

| Screenshot                                                                                                                           | Description                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| <img width="2874" height="1536" alt="image" src="https://github.com/user-attachments/assets/f914caca-ffa9-4fde-b3ff-f4c16b8e0f0a" /> | Sequential test: final snapshot of both caches and the statistics |
| <img width="2880" height="1524" alt="image" src="https://github.com/user-attachments/assets/8c54ea8e-4adf-476d-99a6-23beeb993a5e" /> | Mid-repeat test: final snapshot of both caches and the statistics |
| <img width="2642" height="1490" alt="image" src="https://github.com/user-attachments/assets/99911650-713c-42fe-b338-756fde7ccf54" /> | Random test: final snapshot of both caches and the statistics     |

### 8.4. Features

| Screenshot                                                                                                                                                                                                                                                                                                                                                                                                                          | Description                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| <img width="2878" height="1510" alt="image" src="https://github.com/user-attachments/assets/b994f619-8675-4f34-affd-2ec0d7e317da" />                                                                                                                                                                                                                                                                                                | One frame of the step-by-step animated trace                                                |
| <img width="2880" height="1528" alt="image" src="https://github.com/user-attachments/assets/5c8cd8e7-6c98-4f85-b1ee-af3465623f86" />                                                                                                                                                                                                                                                                                                | Text trace log, shown together with the final snapshot                                      |
| <img width="1164" height="1188" alt="image" src="https://github.com/user-attachments/assets/8b9ba98e-eeb1-4412-a254-c990eb269a4e" />                                                                                                                                                                                                                                                                                                | Fully Associative snapshot with the age column for Most Recently Used replacement           |
| <img width="2352" height="1210" alt="Screenshot 2026-12-06 164953" src="https://github.com/user-attachments/assets/b6bf2315-7ec7-4827-9e17-18574ec2a1f8" />                                                                                                                                                                                                                                                                         | Side-by-side comparison of both caches on the same sequence                                 |
| <img width="2880" height="1706" alt="image" src="https://github.com/user-attachments/assets/21d68fd9-20c2-4e36-93c5-0a463bafda9f" />                                                                                                                                                                                                                                                                                                | Exported trace log file                                                                     |
| <img width="382" height="460" alt="Screenshot 2026-12-06 175227" src="https://github.com/user-attachments/assets/eded99ef-6076-4e91-97f2-020fead24763" /> <img width="2880" height="1516" alt="image" src="https://github.com/user-attachments/assets/f3f0a9f1-1963-4814-8687-580b9ec3d85d" /> <img width="2880" height="1520" alt="image" src="https://github.com/user-attachments/assets/01c1265b-0b59-430d-b4a4-905c09498602" /> | Custom test case, left to right: input panel, load-through result, non-load-through result. |

_Custom test case: the user enters the sequence 0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3 (block size 16, 16 cache blocks)_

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
    │   ├── cacheEngine.ts    # Direct Mapped and Fully Associative logic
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
