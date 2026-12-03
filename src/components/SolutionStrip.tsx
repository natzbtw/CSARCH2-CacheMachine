import type { CSSProperties } from 'react';
import type {
  CacheOrg,
  CombinedSimulationResult,
  SingleSimulationTrace,
} from '../simulation/cacheEngine';
import {
  BLOCK_ADDRESS_BITS,
  addressFields,
  amatDerivation,
  costFormula,
  explainDirectMapped,
  explainFullyAssociative,
  slotsBefore,
  type Seg,
} from '../simulation/explain';
import type { DisplayMode, OrgViewMode } from './HeaderBar';

interface SolutionStripProps {
  simulation: CombinedSimulationResult;
  currentStep: number; // 0..sequence.length
  orgView: OrgViewMode;
  displayMode: DisplayMode;
}

const ORG_LABEL: Record<CacheOrg, string> = { dm: 'DM', 'fa-mru': 'FA' };

function renderSeg(seg: Seg, key: number) {
  return seg.kind ? (
    <span key={key} className={`seg seg--${seg.kind}`}>
      {seg.text}
    </span>
  ) : (
    <span key={key}>{seg.text}</span>
  );
}

/** Clauses never break inside; a worked line wraps only at its separators. */
export function Segments({ segs }: { segs: Seg[] }) {
  const clauses: Seg[][] = [[]];
  segs.forEach((seg) => {
    if (seg.kind === 'sep') clauses.push([]);
    else clauses[clauses.length - 1].push(seg);
  });
  return (
    <>
      {clauses.map((clause, ci) => (
        <span key={ci}>
          {ci > 0 && ' '}
          <span className="clause">
            {ci > 0 && '· '}
            {clause.map(renderSeg)}
          </span>
        </span>
      ))}
    </>
  );
}

function BitBar({
  block,
  simulation,
  showDm,
  showFa,
}: {
  block: number;
  simulation: CombinedSimulationResult;
  showDm: boolean;
  showFa: boolean;
}) {
  const { config } = simulation;
  const f = addressFields(block, config);
  const cols = BLOCK_ADDRESS_BITS + f.wordBits;
  const gridStyle = { '--cols': cols } as CSSProperties;

  return (
    <figure className="bitbar">
      <figcaption className="bitbar__caption num">
        block <strong>{block}</strong> = {f.bits}
        <sub>2</sub>
        {showDm && (
          <>
            {' · '}tag = ⌊{block} ÷ {config.cacheBlocks}⌋ ={' '}
            <span className="seg seg--tag">{f.dmTag}</span>
            {' · '}index = {block} mod {config.cacheBlocks} ={' '}
            <span className="seg seg--index">{f.dmIndex}</span>
          </>
        )}
      </figcaption>

      <div className="bitbar__grid num" style={gridStyle}>
        {f.bits.split('').map((bit, i) => {
          const isIndex = showDm && i >= f.tagBits;
          return (
            <span
              key={i}
              className={`bit ${isIndex ? 'bit--index' : 'bit--tag'}`}
            >
              {bit}
            </span>
          );
        })}
        {Array.from({ length: f.wordBits }, (_, i) => (
          <span key={`w${i}`} className="bit bit--word" aria-hidden="true">
            w
          </span>
        ))}

        {showDm && (
          <>
            <span
              className="bracket bracket--tag"
              style={{ gridColumn: `1 / span ${f.tagBits}` }}
            >
              DM tag · {f.tagBits} bits
            </span>
            <span
              className="bracket bracket--index"
              style={{ gridColumn: `${f.tagBits + 1} / span ${f.indexBits}` }}
            >
              index · {f.indexBits}
            </span>
            <span
              className="bracket bracket--word"
              style={{
                gridColumn: `${BLOCK_ADDRESS_BITS + 1} / span ${f.wordBits}`,
              }}
            >
              word · {f.wordBits}
            </span>
          </>
        )}
        {showFa && (
          <>
            <span
              className="bracket bracket--tag"
              style={{ gridColumn: `1 / span ${BLOCK_ADDRESS_BITS}` }}
            >
              FA tag · all {BLOCK_ADDRESS_BITS} bits, no index
            </span>
            <span
              className="bracket bracket--word"
              style={{
                gridColumn: `${BLOCK_ADDRESS_BITS + 1} / span ${f.wordBits}`,
              }}
            >
              word · {f.wordBits}
            </span>
          </>
        )}
      </div>
    </figure>
  );
}

function stepLine(
  trace: SingleSimulationTrace,
  stepIndex: number,
  org: CacheOrg,
) {
  const step = trace.steps[stepIndex];
  const before = slotsBefore(trace.steps, trace.initialSlots, stepIndex);
  const segs =
    org === 'dm'
      ? explainDirectMapped(step, before, trace.config)
      : explainFullyAssociative(step, before, trace.config);
  return { segs, cost: costFormula(step.outcome, trace.config) };
}

export function SolutionStrip({
  simulation,
  currentStep,
  orgView,
  displayMode,
}: SolutionStripProps) {
  const total = simulation.sequence.length;
  const showDm = orgView !== 'fa-mru';
  const showFa = orgView !== 'dm';
  const orgs: { org: CacheOrg; trace: SingleSimulationTrace }[] = [];
  if (showDm) orgs.push({ org: 'dm', trace: simulation.dm });
  if (showFa) orgs.push({ org: 'fa-mru', trace: simulation.faMru });

  if (total === 0) {
    return (
      <section className="solution" aria-label="Worked solution">
        <h2 className="solution__heading">No accesses to run</h2>
        <p className="solution__hint">
          Enter at least one block number in the custom sequence.
        </p>
      </section>
    );
  }

  if (displayMode === 'final-snapshot') {
    return (
      <section className="solution" aria-label="Final results">
        <h2 className="solution__heading">
          Final snapshot · all {total} accesses
        </h2>
        <div className="solution__lines" aria-live="polite">
          {orgs.map(({ org, trace }) => {
            const s = trace.finalStats;
            return (
              <p key={org} className="worked-line num">
                <span className="worked-line__org">{ORG_LABEL[org]}</span>
                <span className="worked-line__text">
                  {s.hits} of {s.totalAccesses} hit ·{' '}
                  <span className="seg seg--hit">{s.hitRate.toFixed(1)}%</span>{' '}
                  hit rate
                </span>
                <span className="worked-line__cost worked-line__cost--amat">
                  {amatDerivation(s)}
                </span>
              </p>
            );
          })}
        </div>
      </section>
    );
  }

  if (currentStep === 0) {
    const nextBlock = simulation.sequence[0];
    return (
      <section className="solution" aria-label="Worked solution">
        <h2 className="solution__heading">
          Empty cache · first access is block{' '}
          <span className="num">{nextBlock}</span>
        </h2>
        <BitBar
          block={nextBlock}
          simulation={simulation}
          showDm={showDm}
          showFa={showFa}
        />
        <p className="solution__hint" aria-live="polite">
          Every slot starts with V = 0, so the first access to any block is a
          miss. Press <kbd>Next</kbd> or <kbd>→</kbd> to work it out.
        </p>
      </section>
    );
  }

  const idx = currentStep - 1;
  const block = simulation.sequence[idx];

  return (
    <section className="solution" aria-label="Worked solution">
      <h2 className="solution__heading">
        Step <span className="num">{currentStep}</span> · access block{' '}
        <span className="num">{block}</span>
      </h2>
      <BitBar
        block={block}
        simulation={simulation}
        showDm={showDm}
        showFa={showFa}
      />
      <div className="solution__lines" aria-live="polite">
        {orgs.map(({ org, trace }) => {
          const { segs, cost } = stepLine(trace, idx, org);
          return (
            <p key={org} className="worked-line num">
              <span className="worked-line__org">{ORG_LABEL[org]}</span>
              <span className="worked-line__text">
                <Segments segs={segs} />
              </span>
              <span className="worked-line__cost">{cost}</span>
            </p>
          );
        })}
      </div>
    </section>
  );
}
