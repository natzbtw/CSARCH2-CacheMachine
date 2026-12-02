interface PlaybackBarProps {
  currentStep: number;
  totalSteps: number;
  accessedBlock: number | null;
  isPlaying: boolean;
  speed: number;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onJumpEnd: () => void;
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];

export function PlaybackBar({
  currentStep,
  totalSteps,
  accessedBlock,
  isPlaying,
  speed,
  onPrev,
  onTogglePlay,
  onNext,
  onJumpEnd,
  onSpeedChange,
}: PlaybackBarProps) {
  const pct = totalSteps > 0 ? Math.round((currentStep / totalSteps) * 100) : 0;

  return (
    <div className="card playback-bar" aria-label="Playback controls">
      <div className="playback-buttons">
        <button
          type="button"
          className="btn"
          onClick={onPrev}
          disabled={currentStep <= 0}
        >
          Prev
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={onTogglePlay}
          disabled={totalSteps === 0}
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={onNext}
          disabled={currentStep >= totalSteps}
        >
          Next
        </button>
        <button
          type="button"
          className="btn"
          onClick={onJumpEnd}
          disabled={currentStep >= totalSteps}
        >
          End
        </button>
      </div>

      <div className="playback-progress">
        <div className="playback-meta">
          <span>
            {currentStep === 0
              ? `Step 0 / ${totalSteps} — Initial Empty Cache`
              : `Step ${currentStep} / ${totalSteps} — Accessing Block ${accessedBlock}`}
          </span>
          <span className="playback-pct">{pct}%</span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <select
        className="speed-select"
        aria-label="Playback speed"
        value={speed}
        onChange={(e) => onSpeedChange(Number(e.target.value))}
      >
        {SPEED_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}x
          </option>
        ))}
      </select>
    </div>
  );
}
