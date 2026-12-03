import { Icon } from './Icon';

interface PlaybackBarProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  onSeek: (step: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];

export function PlaybackBar({
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  onSeek,
  onTogglePlay,
  onSpeedChange,
}: PlaybackBarProps) {
  const atStart = currentStep <= 0;
  const atEnd = currentStep >= totalSteps;

  return (
    <div className="transport" role="group" aria-label="Step controls">
      <div className="transport__buttons">
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => onSeek(0)}
          disabled={atStart}
          aria-label="Back to empty cache (Home)"
          title="Back to empty cache (Home)"
        >
          <Icon name="first" />
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => onSeek(currentStep - 1)}
          disabled={atStart}
          title="Previous access (←)"
        >
          <Icon name="prev" />
          Prev
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onSeek(currentStep + 1)}
          disabled={atEnd}
          title="Next access (→)"
        >
          Next
          <Icon name="next" />
        </button>
        <button
          type="button"
          className="btn"
          onClick={onTogglePlay}
          disabled={totalSteps === 0}
          title="Play or pause (Space)"
        >
          <Icon name={isPlaying ? 'pause' : 'play'} />
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="btn btn--icon"
          onClick={() => onSeek(totalSteps)}
          disabled={atEnd}
          aria-label="Jump to last access (End)"
          title="Jump to last access (End)"
        >
          <Icon name="last" />
        </button>
      </div>

      <input
        type="range"
        className="transport__scrubber"
        min={0}
        max={totalSteps}
        step={1}
        value={currentStep}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Step"
        aria-valuetext={`Step ${currentStep} of ${totalSteps}`}
        disabled={totalSteps === 0}
        style={{
          ['--fill' as string]: `${totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0}%`,
        }}
      />

      <span className="transport__count num">
        {currentStep} / {totalSteps}
      </span>

      <label className="transport__speed">
        <span className="visually-hidden">Playback speed</span>
        <select
          className="select-input select-input--compact"
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
        >
          {SPEED_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}×
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
