import {
  MAIN_MEMORY_BLOCKS,
  type ReadPolicy,
  type SimulationConfig,
} from '../simulation/cacheEngine';
import type { TestCaseType } from '../simulation/testCases';

const BLOCK_SIZE_OPTIONS = [2, 4, 8, 16, 32, 64, 128];
const CACHE_BLOCK_OPTIONS = [4, 8, 16, 32, 64, 128];

interface ConfigSidebarProps {
  config: SimulationConfig;
  onConfigChange: (next: SimulationConfig) => void;
  testCase: TestCaseType;
  onTestCaseChange: (next: TestCaseType) => void;
  sequence: number[];
  customInput: string;
  onCustomInputChange: (raw: string) => void;
  customError: string | null;
  onRegenerateRandom: () => void;
  currentStep: number; // 0..sequence.length
  onRun: () => void;
  onReset: () => void;
}

export function ConfigSidebar({
  config,
  onConfigChange,
  testCase,
  onTestCaseChange,
  sequence,
  customInput,
  onCustomInputChange,
  customError,
  onRegenerateRandom,
  currentStep,
  onRun,
  onReset,
}: ConfigSidebarProps) {
  const handleReadPolicy = (readPolicy: ReadPolicy) => {
    onConfigChange({ ...config, readPolicy });
  };

  return (
    <aside className="sidebar" aria-label="Simulation configuration">
      <section className="sidebar-section">
        <h2 className="section-heading">Parameters</h2>

        <div className="field">
          <label className="field-label" htmlFor="block-size">
            Block Size
          </label>
          <select
            id="block-size"
            className="select-input"
            value={config.blockSize}
            onChange={(e) =>
              onConfigChange({
                ...config,
                blockSize: Number(e.target.value),
              })
            }
          >
            {BLOCK_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size} words
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="cache-blocks">
            Cache Blocks (n)
          </label>
          <select
            id="cache-blocks"
            className="select-input"
            value={config.cacheBlocks}
            onChange={(e) =>
              onConfigChange({
                ...config,
                cacheBlocks: Number(e.target.value),
              })
            }
          >
            {CACHE_BLOCK_OPTIONS.map((blocks) => (
              <option key={blocks} value={blocks}>
                {blocks}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <span className="field-label">Main Memory</span>
          <span className="field-static">
            {MAIN_MEMORY_BLOCKS} blocks (fixed)
          </span>
        </div>

        <div className="field">
          <span className="field-label">Read Policy</span>
          <div className="segmented segmented--full">
            <button
              type="button"
              className={`segmented__btn ${
                config.readPolicy === 'non-load-through'
                  ? 'segmented__btn--active'
                  : ''
              }`}
              onClick={() => handleReadPolicy('non-load-through')}
            >
              Non-load-through
            </button>
            <button
              type="button"
              className={`segmented__btn ${
                config.readPolicy === 'load-through'
                  ? 'segmented__btn--active'
                  : ''
              }`}
              onClick={() => handleReadPolicy('load-through')}
            >
              Load-through
            </button>
          </div>
        </div>

        <details className="timing-details">
          <summary className="timing-summary">
            <span>Access Timing</span>
            <span>
              {config.cacheAccessTime} ns / {config.memoryAccessTime} ns
            </span>
          </summary>
          <div className="timing-grid">
            <div className="field">
              <label className="field-label" htmlFor="cache-time">
                Cache (ns)
              </label>
              <input
                id="cache-time"
                type="number"
                min={1}
                step={1}
                className="number-input"
                value={config.cacheAccessTime}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  onConfigChange({ ...config, cacheAccessTime: val });
                }}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="mem-time">
                Memory (ns)
              </label>
              <input
                id="mem-time"
                type="number"
                min={1}
                step={1}
                className="number-input"
                value={config.memoryAccessTime}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  onConfigChange({ ...config, memoryAccessTime: val });
                }}
              />
            </div>
          </div>
          <p className="timing-note">
            Hit = T<sub>c</sub>. Miss ={' '}
            {config.readPolicy === 'load-through'
              ? 'T_c + T_m (Load-through)'
              : 'T_c + B × T_m + T_c (Non-load-through)'}
            .
          </p>
        </details>
      </section>

      <section className="sidebar-section">
        <h2 className="section-heading">Test Case</h2>

        <div className="testcase-grid">
          <button
            type="button"
            className={`testcase-btn ${
              testCase === 'sequential' ? 'testcase-btn--active' : ''
            }`}
            onClick={() => onTestCaseChange('sequential')}
          >
            Sequential
          </button>
          <button
            type="button"
            className={`testcase-btn ${
              testCase === 'mid-repeat' ? 'testcase-btn--active' : ''
            }`}
            onClick={() => onTestCaseChange('mid-repeat')}
          >
            Mid-Repeat
          </button>
          <button
            type="button"
            className={`testcase-btn ${
              testCase === 'random' ? 'testcase-btn--active' : ''
            }`}
            onClick={() => onTestCaseChange('random')}
          >
            Random (64)
          </button>
          <button
            type="button"
            className={`testcase-btn ${
              testCase === 'custom' ? 'testcase-btn--active' : ''
            }`}
            onClick={() => onTestCaseChange('custom')}
          >
            Custom
          </button>
        </div>

        <div className="sequence-header">
          <span>
            {sequence.length} {sequence.length === 1 ? 'access' : 'accesses'}
          </span>
          {testCase === 'random' && (
            <button
              type="button"
              className="text-action-btn"
              onClick={onRegenerateRandom}
            >
              Regenerate
            </button>
          )}
        </div>

        {testCase === 'custom' ? (
          <div className="field">
            <textarea
              className="sequence-textarea"
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              placeholder="e.g. 0, 1, 2, 3, 4, 5, 6, 7"
              aria-label="Custom block access sequence"
            />
            {customError && <p className="field-error">{customError}</p>}
          </div>
        ) : (
          <div
            className="sequence-preview"
            aria-label="Block access sequence preview"
          >
            {sequence.map((block, idx) => {
              const isCurrent = currentStep === idx + 1;
              const isPast = currentStep > idx + 1;
              return (
                <span key={`${idx}-${block}`}>
                  <span
                    className={`seq-token ${
                      isCurrent
                        ? 'seq-token--active'
                        : isPast
                          ? 'seq-token--past'
                          : ''
                    }`}
                  >
                    {block}
                  </span>
                  {idx < sequence.length - 1 ? ', ' : ''}
                </span>
              );
            })}
          </div>
        )}
      </section>

      <div className="sidebar-actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={onRun}
          disabled={testCase === 'custom' && customError !== null}
        >
          Run
        </button>
        <button type="button" className="btn" onClick={onReset}>
          Reset
        </button>
      </div>
    </aside>
  );
}
