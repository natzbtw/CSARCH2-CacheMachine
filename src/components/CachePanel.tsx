import { useEffect, useRef } from 'react';
import {
  createEmptyStats,
  type CacheOrg,
  type SingleSimulationTrace,
} from '../simulation/cacheEngine';

interface CachePanelProps {
  title: string;
  org: CacheOrg;
  trace: SingleSimulationTrace;
  currentStep: number; // 0..steps.length
}

export function CachePanel({ title, org, trace, currentStep }: CachePanelProps) {
  const tableWrapRef = useRef<HTMLDivElement | null>(null);
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const rowRefs = useRef<Map<number, HTMLTableRowElement>>(new Map());

  const activeStepResult =
    currentStep > 0 && currentStep <= trace.steps.length
      ? trace.steps[currentStep - 1]
      : null;

  const targetSlot = activeStepResult ? activeStepResult.targetSlot : null;

  // Keep the hit/missed row centered inside the scrollable table container
  useEffect(() => {
    const container = tableWrapRef.current;
    if (!container) return;

    if (targetSlot === null) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const row = rowRefs.current.get(targetSlot);
    if (!row) return;

    const headerHeight = theadRef.current ? theadRef.current.offsetHeight : 0;
    const visibleHeight = container.clientHeight - headerHeight;
    const targetTop = Math.max(
      0,
      row.offsetTop - headerHeight - (visibleHeight - row.offsetHeight) / 2
    );

    container.scrollTo({ top: targetTop, behavior: 'smooth' });
  }, [targetSlot, currentStep]);

  const slots = activeStepResult ? activeStepResult.slots : trace.initialSlots;
  const stats = activeStepResult ? activeStepResult.stats : createEmptyStats();

  return (
    <section className="card cache-panel" aria-label={title}>
      <div className="cache-panel__header">
        <h2 className="cache-panel__title">{title}</h2>
        <span className="cache-panel__subtitle">
          {org === 'dm' ? 'Slot = Block mod n' : 'Evict Most Recently Used'}
        </span>
      </div>

      <div className="cache-table-wrap" ref={tableWrapRef}>
        <table className="cache-table">
          <thead ref={theadRef}>
            <tr>
              <th>Slot</th>
              <th>Valid</th>
              <th>Block</th>
              <th>Event</th>
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => {
              const isTarget =
                activeStepResult !== null &&
                activeStepResult.targetSlot === slot.slot;
              const rowClass = isTarget
                ? activeStepResult.outcome === 'HIT'
                  ? 'cache-row--hit'
                  : 'cache-row--miss'
                : '';

              return (
                <tr
                  key={slot.slot}
                  ref={(el) => {
                    if (el) {
                      rowRefs.current.set(slot.slot, el);
                    } else {
                      rowRefs.current.delete(slot.slot);
                    }
                  }}
                  className={rowClass}
                >
                  <td>{slot.slot}</td>
                  <td>{slot.valid ? '1' : '0'}</td>
                  <td>{slot.block !== null ? slot.block : '—'}</td>
                  <td>
                    <span className="event-cell">
                      {isTarget ? (
                        activeStepResult.outcome === 'HIT' ? (
                          <span className="event-text--hit">HIT</span>
                        ) : (
                          <span className="event-text--miss">
                            {activeStepResult.evictedBlock !== null
                              ? `MISS (evict ${activeStepResult.evictedBlock})`
                              : 'MISS (load)'}
                          </span>
                        )
                      ) : (
                        <span className="event-text--idle">—</span>
                      )}
                      {org === 'fa-mru' && slot.isMru && (
                        <span className="mru-badge">MRU</span>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="stats-grid" aria-label={`${title} statistics`}>
        <div className="stat-item">
          <span className="stat-label">Accesses</span>
          <span className="stat-value">{stats.totalAccesses}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Hits</span>
          <span className="stat-value">{stats.hits}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Misses</span>
          <span className="stat-value">{stats.misses}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Hit Rate</span>
          <span className="stat-value">{stats.hitRate.toFixed(1)}%</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Miss Rate</span>
          <span className="stat-value">{stats.missRate.toFixed(1)}%</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">AMAT</span>
          <span className="stat-value">{stats.amat.toFixed(1)} ns</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Total Time</span>
          <span className="stat-value">
            {stats.totalAccessTime.toFixed(0)} ns
          </span>
        </div>
      </div>
    </section>
  );
}
