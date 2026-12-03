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

function renderEventInline(step: StepResult, isFaMru: boolean) {
  const details: string[] = [`slot ${step.targetSlot}`];
  if (step.evictedBlock !== null) {
    // Name MRU only where it actually picked the victim
    details.push(
      isFaMru ? `evict ${step.evictedBlock} (MRU)` : `evict ${step.evictedBlock}`,
    );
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
  const [copyFailed, setCopyFailed] = useState(false);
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
      setCopyFailed(true);
      window.setTimeout(() => setCopyFailed(false), 2400);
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
    <section className="panel trace-panel" aria-label="Cache memory trace log">
      <div className="trace-header">
        <div className="trace-header-left">
          <h2 className="trace-title">Trace log</h2>
          <div className="toggle-group toggle-group--light" role="group" aria-label="Trace filter">
            <button
              type="button"
              aria-pressed={filter === 'all'}
              className="toggle-group__btn"
              onClick={() => onFilterChange('all')}
            >
              All
            </button>
            <button
              type="button"
              aria-pressed={filter === 'dm'}
              className="toggle-group__btn"
              onClick={() => onFilterChange('dm')}
            >
              DM
            </button>
            <button
              type="button"
              aria-pressed={filter === 'fa-mru'}
              className="toggle-group__btn"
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
            {copied ? 'Copied' : copyFailed ? 'Copy blocked, use Export' : 'Copy'}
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
            Nothing logged yet. Press Next (→) to run the first access.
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
                <span className="trace-block num">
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
