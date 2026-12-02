export type OrgViewMode = "side-by-side" | "dm" | "fa-mru";
export type DisplayMode = "step-by-step" | "final-snapshot";

interface HeaderBarProps {
  orgView: OrgViewMode;
  onOrgViewChange: (mode: OrgViewMode) => void;
  displayMode: DisplayMode;
  onDisplayModeChange: (mode: DisplayMode) => void;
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
        <h1 className="header-title">Cache Memory Simulator</h1>
        <p className="header-subtitle">
          Direct Mapping vs. Full Associative with Most Recently Used
          replacement policy
        </p>
      </div>

      <div className="header-controls">
        <div
          className="segmented"
          role="tablist"
          aria-label="Cache organization view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={orgView === "side-by-side"}
            className={`segmented__btn ${
              orgView === "side-by-side" ? "segmented__btn--active" : ""
            }`}
            onClick={() => onOrgViewChange("side-by-side")}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={orgView === "dm"}
            className={`segmented__btn ${
              orgView === "dm" ? "segmented__btn--active" : ""
            }`}
            onClick={() => onOrgViewChange("dm")}
          >
            Direct Mapped
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={orgView === "fa-mru"}
            className={`segmented__btn ${
              orgView === "fa-mru" ? "segmented__btn--active" : ""
            }`}
            onClick={() => onOrgViewChange("fa-mru")}
          >
            FA + MRU
          </button>
        </div>

        <div className="header-divider" aria-hidden="true" />

        <div
          className="segmented"
          role="tablist"
          aria-label="Simulation display mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={displayMode === "step-by-step"}
            className={`segmented__btn ${
              displayMode === "step-by-step" ? "segmented__btn--active" : ""
            }`}
            onClick={() => onDisplayModeChange("step-by-step")}
          >
            Step-by-Step
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={displayMode === "final-snapshot"}
            className={`segmented__btn ${
              displayMode === "final-snapshot" ? "segmented__btn--active" : ""
            }`}
            onClick={() => onDisplayModeChange("final-snapshot")}
          >
            Final Snapshot
          </button>
        </div>
      </div>
    </header>
  );
}
