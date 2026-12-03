export type OrgViewMode = 'side-by-side' | 'dm' | 'fa-mru';
export type DisplayMode = 'step-by-step' | 'final-snapshot';

interface HeaderBarProps {
  orgView: OrgViewMode;
  onOrgViewChange: (mode: OrgViewMode) => void;
  displayMode: DisplayMode;
  onDisplayModeChange: (mode: DisplayMode) => void;
}

interface ToggleGroupProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function ToggleGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: ToggleGroupProps<T>) {
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          className="toggle-group__btn"
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function HeaderBar({
  orgView,
  onOrgViewChange,
  displayMode,
  onDisplayModeChange,
}: HeaderBarProps) {
  return (
    <header className="header-bar">
      <div className="header-brand">
        <h1 className="header-title">Machine 8 Cache Simulator</h1>
        <p className="header-subtitle">
          Direct Mapped vs. Fully Associative with MRU replacement
        </p>
      </div>

      <div className="header-controls">
        <ToggleGroup
          label="Cache organization view"
          value={orgView}
          onChange={onOrgViewChange}
          options={[
            { value: 'side-by-side', label: 'Side by side' },
            { value: 'dm', label: 'Direct Mapped' },
            { value: 'fa-mru', label: 'FA + MRU' },
          ]}
        />
        <ToggleGroup
          label="Display mode"
          value={displayMode}
          onChange={onDisplayModeChange}
          options={[
            { value: 'step-by-step', label: 'Step by step' },
            { value: 'final-snapshot', label: 'Final snapshot' },
          ]}
        />
      </div>
    </header>
  );
}
