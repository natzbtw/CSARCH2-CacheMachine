import { useEffect, useRef, useState } from 'react';
import {
  buildPlainTextLog,
  type CombinedSimulationResult,
  type StepResult,
} from '../simulation/cacheEngine';

export type TraceFilter = 'all' | 'dm' | 'fa-mru';

interface TraceLogPanelProps {
  result: CombinedSimulationResult;
  visibleSteps: number; // 0..sequence.length
  filter: TraceFilter;
  onFilterChange: (filter: TraceFilter) => void;
}

function renderEventInline(step: StepResult, includeMru: boolean) {
  const details: string[] = [`slot ${step.targetSlot}`];
  if (step.evictedBlock !== null) {
    details.push(`evict ${step.evictedBlock}`);
  }
  if (includeMru) {
    details.push('MRU');
  }
  return (
    <>
      <span
        className={
          step.outcome === 'HIT' ? 'event-text--hit' : 'event-text--miss'
        }
      >
        {step.outcome}
      </span>
      {` (${details.join(', ')})`}
    </>
  );
}

export function TraceLogPanel({
  result,
  visibleSteps,
  filter,
  onFilterChange,
}: TraceLogPanelProps) {
  const [copied, setCopied] = useState(false);
  const logBoxRef = useRef<HTMLDivElement | null>(null);

  // Keep the latest trace line scrolled into view during step-by-step playback
  useEffect(() => {
    const el = logBoxRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [visibleSteps, filter]);

  const handleCopy = async () => {
    const text = buildPlainTextLog(result, filter, visibleSteps);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback if clipboard API is unavailable
    }
  };

  const handleExport = () => {
    const text = buildPlainTextLog(result, filter, visibleSteps);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `machine8-trace-${filter}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const count = Math.min(visibleSteps, result.sequence.length);

  return (
    <section className="card trace-panel" aria-label="Cache memory trace log">
      <div className="trace-header">
        <div className="trace-header-left">
          <h2 className="trace-title">Trace Log</h2>
          <div className="trace-tabs" role="tablist" aria-label="Trace filter">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`trace-tab ${
                filter === 'all' ? 'trace-tab--active' : ''
              }`}
              onClick={() => onFilterChange('all')}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'dm'}
              className={`trace-tab ${
                filter === 'dm' ? 'trace-tab--active' : ''
              }`}
              onClick={() => onFilterChange('dm')}
            >
              DM
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'fa-mru'}
              className={`trace-tab ${
                filter === 'fa-mru' ? 'trace-tab--active' : ''
              }`}
              onClick={() => onFilterChange('fa-mru')}
            >
              FA + MRU
            </button>
          </div>
        </div>

        <div className="trace-actions">
          <button
            type="button"
            className="btn btn--sm"
            onClick={handleCopy}
            disabled={count === 0}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={handleExport}
            disabled={count === 0}
          >
            Export .txt
          </button>
        </div>
      </div>

      <div className="trace-log-box" ref={logBoxRef}>
        {count === 0 ? (
          <div className="trace-empty">
            Press Play, Next, or Run to step through the cache trace.
          </div>
        ) : (
          Array.from({ length: count }, (_, idx) => {
            const dmStep = result.dm.steps[idx];
            const faStep = result.faMru.steps[idx];
            const isCurrent = idx === count - 1;

            return (
              <div
                key={idx}
                className={`trace-line ${
                  isCurrent ? 'trace-line--current' : ''
                }`}
              >
                <span className="trace-step-num">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="trace-block">
                  Block {result.sequence[idx]}
                </span>
                {(filter === 'all' || filter === 'dm') && (
                  <span className="trace-col">
                    DM: {renderEventInline(dmStep, false)}
                  </span>
                )}
                {(filter === 'all' || filter === 'fa-mru') && (
                  <span className="trace-col">
                    FA+MRU: {renderEventInline(faStep, true)}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
