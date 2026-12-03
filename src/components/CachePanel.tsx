import { useEffect, useRef } from 'react';
import {
  createEmptyStats,
  type CacheOrg,
  type SingleSimulationTrace,
} from '../simulation/cacheEngine';
import { amatDerivation, dmTagOf, formatNs } from '../simulation/explain';

interface CachePanelProps {
  title: string;
  org: CacheOrg;
  trace: SingleSimulationTrace;
  currentStep: number; // 0..steps.length
}

const RULE: Record<CacheOrg, string> = {
  dm: 'Each block has one slot: block mod n',
  'fa-mru': 'Any block, any slot · when full, evict the most recently used',
};

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CachePanel({ title, org, trace, currentStep }: CachePanelProps) {
  const tableWrapRef = useRef<HTMLDivElement | null>(null);
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());

  const active =
    currentStep > 0 && currentStep <= trace.steps.length
      ? trace.steps[currentStep - 1]
      : null;
  const targetSlot = active ? active.targetSlot : null;
  const n = trace.config.cacheBlocks;

  // Keep the active row in view inside the scrollable table
  useEffect(() => {
    const container = tableWrapRef.current;
    if (!container || container.scrollHeight <= container.clientHeight) return;
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';

    if (targetSlot === null) {
      container.scrollTo({ top: 0, behavior });
      return;
    }
    const row = rowRefs.current.get(targetSlot);
    if (!row) return;
    const headerHeight = theadRef.current ? theadRef.current.offsetHeight : 0;
    const visibleHeight = container.clientHeight - headerHeight;
    const top = Math.max(
      0,
      row.offsetTop - headerHeight - (visibleHeight - row.offsetHeight) / 2,
    );
    container.scrollTo({ top, behavior });
  }, [targetSlot, currentStep]);

  const slots = active ? active.slots : trace.initialSlots;
  const stats = active ? active.stats : createEmptyStats();
  const isFull = slots.every((s) => s.valid);
  const nextFillSlot = isFull ? -1 : slots.findIndex((s) => !s.valid);

  return (
    <section className="panel cache-panel" aria-labelledby={`${org}-title`}>
      <header className="cache-panel__header">
        <h2 className="cache-panel__title" id={`${org}-title`}>
          {title}
        </h2>
        <p className="cache-panel__rule">{RULE[org]}</p>
      </header>

      <div className="kpis">
        <div className="kpi">
          <span className="kpi__label">Hit rate</span>
          <span className="kpi__value num">{stats.hitRate.toFixed(1)}%</span>
          <span className="kpi__sub num">
            {stats.hits} of {stats.totalAccesses} hit
          </span>
        </div>
        <div className="kpi">
          <span className="kpi__label">AMAT</span>
          <span className="kpi__value num">{stats.amat.toFixed(2)} ns</span>
          <span className="kpi__sub num">{amatDerivation(stats)}</span>
        </div>
      </div>

      <dl className="counts num">
        <div>
          <dt>Misses</dt>
          <dd>{stats.misses}</dd>
        </div>
        <div>
          <dt>Miss rate</dt>
          <dd>{stats.missRate.toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Total time</dt>
          <dd>{formatNs(stats.totalAccessTime)}</dd>
        </div>
      </dl>

      <div className="cache-table-wrap" ref={tableWrapRef}>
        <table className="cache-table num">
          <caption className="visually-hidden">
            {title} cache slots after step {currentStep}
          </caption>
          <thead ref={theadRef}>
            <tr>
              <th scope="col">Slot</th>
              <th scope="col">Valid</th>
              {org === 'dm' ? (
                <>
                  <th scope="col">Tag</th>
                  <th scope="col">Block</th>
                </>
              ) : (
                <>
                  <th scope="col">Tag (= block)</th>
                  <th scope="col">Last used (step)</th>
                </>
              )}
              <th scope="col">This step</th>
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => {
              const isTarget = active !== null && active.targetSlot === slot.slot;
              const outcomeClass = isTarget
                ? active.outcome === 'HIT'
                  ? 'row--hit'
                  : 'row--miss'
                : '';
              const tag =
                slot.block === null
                  ? '—'
                  : org === 'dm'
                    ? dmTagOf(slot.block, n)
                    : slot.block;

              return (
                <tr
                  key={slot.slot}
                  ref={(el) => {
                    if (el) rowRefs.current.set(slot.slot, el);
                    else rowRefs.current.delete(slot.slot);
                  }}
                  className={outcomeClass}
                  aria-current={isTarget ? 'step' : undefined}
                >
                  <td>
                    <span
                      className={
                        isTarget && org === 'dm' ? 'seg seg--index' : undefined
                      }
                    >
                      {slot.slot}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`valid ${slot.valid ? 'valid--on' : ''}`}
                      aria-label={slot.valid ? 'valid' : 'empty'}
                    >
                      {slot.valid ? '1' : '0'}
                    </span>
                  </td>
                  <td>
                    <span className={isTarget ? 'seg seg--tag' : undefined}>
                      {tag}
                    </span>
                  </td>
                  <td>
                    {org === 'dm' ? (
                      (slot.block ?? '—')
                    ) : (
                      <span className="event-cell">
                        {slot.lastUsedStep > 0 ? slot.lastUsedStep : '—'}
                        {isFull && slot.isMru && (
                        <span
                          className="tag-chip tag-chip--victim"
                          title="Most recently used, so MRU evicts this slot on the next miss"
                        >
                          next victim
                        </span>
                      )}
                      {slot.slot === nextFillSlot && (
                        <span
                          className="tag-chip"
                          title="The next miss fills this empty slot"
                        >
                          next fill
                        </span>
                      )}
                      </span>
                    )}
                  </td>
                  <td>
                    {isTarget &&
                      (active.outcome === 'HIT' ? (
                        <span className="event event--hit">HIT</span>
                      ) : (
                        <span className="event event--miss">
                          {active.evictedBlock !== null
                            ? `MISS · evicted ${active.evictedBlock}`
                            : 'MISS · loaded'}
                        </span>
                      ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
