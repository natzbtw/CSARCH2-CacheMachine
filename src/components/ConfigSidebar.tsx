import {
  getMissPenalty,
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
}

const TEST_CASE_NOTES: Record<
  TestCaseType,
  (n: number) => { about: string; predict?: string }
> = {
  sequential: (n) => ({
    about: `Blocks 0 to ${2 * n - 1}, twice. In DM, block b and b + ${n} share a slot.`,
    predict: 'DM misses every access. Watch which blocks FA keeps.',
  }),
  'mid-repeat': (n) => ({
    about: `Blocks 0 to ${n - 1}, then 0 to ${2 * n - 1} twice, then the same in reverse.`,
    predict:
      'FA keeps the repeated low blocks that DM keeps swapping out.',
  }),
  random: () => ({
    about: '64 blocks drawn from 0 to 1023. Regenerate draws a new sequence.',
    predict: 'Repeats are rare, so both hit rates stay low.',
  }),
  custom: () => ({
    about: 'Type block numbers from 0 to 1023, separated by commas or spaces.',
  }),
};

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
}: ConfigSidebarProps) {
  const note = TEST_CASE_NOTES[testCase](config.cacheBlocks);

  const handleReadPolicy = (readPolicy: ReadPolicy) => {
    onConfigChange({ ...config, readPolicy });
  };

  return (
    <aside className="sidebar" aria-label="Simulation configuration">
      <section className="sidebar-section">
        <h2 className="section-heading">Parameters</h2>

        <div className="field">
          <label className="field-label" htmlFor="block-size">
            Block size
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
            Cache blocks (n)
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
          <span className="field-label">Main memory</span>
          <span className="field-static num">
            {MAIN_MEMORY_BLOCKS} blocks · fixed
          </span>
        </div>

        <div className="field">
          <span className="field-label">Read policy</span>
          <div className="toggle-group toggle-group--full" role="group" aria-label="Read policy">
            <button
              type="button"
              className="toggle-group__btn"
              aria-pressed={config.readPolicy === 'non-load-through'}
              onClick={() => handleReadPolicy('non-load-through')}
            >
              Non-load-through
            </button>
            <button
              type="button"
              className="toggle-group__btn"
              aria-pressed={config.readPolicy === 'load-through'}
              onClick={() => handleReadPolicy('load-through')}
            >
              Load-through
            </button>
          </div>
        </div>

        <details className="timing-details" open>
          <summary className="timing-summary">
            <span>Access timing</span>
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
            Hit = T<sub>c</sub>. Miss penalty ={' '}
            <strong>{getMissPenalty(config)} ns</strong> (
            {config.readPolicy === 'load-through' ? (
              <>
                T<sub>c</sub> + T<sub>m</sub>: requested word forwarded straight
                from memory
              </>
            ) : (
              <>
                T<sub>c</sub> + B × T<sub>m</sub> + T<sub>c</sub>: whole block
                of B = {config.blockSize} words loads before read
              </>
            )}
            ). Total ={' '}
            {config.readPolicy === 'load-through' ? (
              <>
                H·B·T<sub>c</sub> + M·B·T<sub>m</sub> + M·T<sub>c</sub>
              </>
            ) : (
              <>
                H·B·T<sub>c</sub> + M·B·(T<sub>m</sub> + T<sub>c</sub>) + M·T
                <sub>c</sub>
              </>
            )}
            .
          </p>
        </details>
      </section>

      <section className="sidebar-section">
        <h2 className="section-heading">Test case</h2>

        <div className="testcase-grid" role="group" aria-label="Test case">
          <button
            type="button"
            className="testcase-btn"
            aria-pressed={testCase === 'sequential'}
            onClick={() => onTestCaseChange('sequential')}
          >
            Sequential
          </button>
          <button
            type="button"
            className="testcase-btn"
            aria-pressed={testCase === 'mid-repeat'}
            onClick={() => onTestCaseChange('mid-repeat')}
          >
            Mid-Repeat
          </button>
          <button
            type="button"
            className="testcase-btn"
            aria-pressed={testCase === 'random'}
            onClick={() => onTestCaseChange('random')}
          >
            Random (64)
          </button>
          <button
            type="button"
            className="testcase-btn"
            aria-pressed={testCase === 'custom'}
            onClick={() => onTestCaseChange('custom')}
          >
            Custom
          </button>
        </div>

        <p className="testcase-note">
          {note.about}
          {note.predict && (
            <>
              {' '}
              <strong>Predict:</strong> {note.predict}
            </>
          )}
        </p>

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
                <span key={`${idx}-${block}`} className="seq-item">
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
                  {idx < sequence.length - 1 ? ',' : ''}
                </span>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
}
