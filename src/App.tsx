import { useEffect, useMemo, useState } from 'react';
import './App.css';
import {
  runMachine8Simulation,
  type SimulationConfig,
} from './simulation/cacheEngine';
import {
  generateMidRepeatSequence,
  generateRandomSequence,
  generateSequentialSequence,
  parseCustomSequence,
  type TestCaseType,
} from './simulation/testCases';
import {
  HeaderBar,
  type DisplayMode,
  type OrgViewMode,
} from './components/HeaderBar';
import { ConfigSidebar } from './components/ConfigSidebar';
import { PlaybackBar } from './components/PlaybackBar';
import { CachePanel } from './components/CachePanel';
import { TraceLogPanel, type TraceFilter } from './components/TraceLogPanel';

const DEFAULT_CONFIG: SimulationConfig = {
  blockSize: 16,
  cacheBlocks: 16,
  readPolicy: 'non-load-through',
  cacheAccessTime: 1,
  memoryAccessTime: 10,
};

export default function App() {
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [orgView, setOrgView] = useState<OrgViewMode>('side-by-side');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('step-by-step');
  const [testCase, setTestCase] = useState<TestCaseType>('sequential');

  // Keep a generated random sequence in state so DM and FA+MRU always share it
  const [randomSequence, setRandomSequence] = useState<number[]>(() =>
    generateRandomSequence(64)
  );
  const [customInput, setCustomInput] = useState<string>(
    '0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3'
  );

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [traceFilter, setTraceFilter] = useState<TraceFilter>('all');

  const parsedCustom = useMemo(
    () => parseCustomSequence(customInput),
    [customInput]
  );

  // Active memory access sequence based on selected test case and cacheBlocks (n)
  const sequence = useMemo(() => {
    switch (testCase) {
      case 'sequential':
        return generateSequentialSequence(config.cacheBlocks);
      case 'mid-repeat':
        return generateMidRepeatSequence(config.cacheBlocks);
      case 'random':
        return randomSequence;
      case 'custom':
        return parsedCustom.error ? [] : parsedCustom.sequence;
    }
  }, [testCase, config.cacheBlocks, randomSequence, parsedCustom]);

  // Run both DM and FA+MRU simulations whenever config or sequence changes
  const simulation = useMemo(
    () => runMachine8Simulation(sequence, config),
    [sequence, config]
  );

  const totalSteps = sequence.length;
  const effectiveStep =
    displayMode === 'final-snapshot'
      ? totalSteps
      : Math.min(currentStep, totalSteps);

  const activePlaying =
    isPlaying && displayMode === 'step-by-step' && effectiveStep < totalSteps;

  // Playback timer for Step-by-Step animated mode
  useEffect(() => {
    if (!activePlaying) {
      return;
    }

    const intervalMs = Math.max(120, Math.round(700 / speed));
    const timer = window.setInterval(() => {
      setCurrentStep((prev) => {
        if (prev + 1 >= totalSteps) {
          setIsPlaying(false);
          return totalSteps;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [activePlaying, speed, totalSteps]);

  const handleConfigChange = (next: SimulationConfig) => {
    setIsPlaying(false);
    setConfig(next);
    setCurrentStep(0);
  };

  const handleTestCaseChange = (next: TestCaseType) => {
    setIsPlaying(false);
    setTestCase(next);
    setCurrentStep(0);
  };

  const handleRegenerateRandom = () => {
    setIsPlaying(false);
    setRandomSequence(generateRandomSequence(64));
    setCurrentStep(0);
  };

  const handleDisplayModeChange = (mode: DisplayMode) => {
    setIsPlaying(false);
    setDisplayMode(mode);
    if (mode === 'final-snapshot') {
      setCurrentStep(totalSteps);
    }
  };

  const handleOrgViewChange = (mode: OrgViewMode) => {
    setOrgView(mode);
    if (mode === 'dm') setTraceFilter('dm');
    else if (mode === 'fa-mru') setTraceFilter('fa-mru');
    else setTraceFilter('all');
  };

  const handleRun = () => {
    if (totalSteps === 0) return;
    if (displayMode === 'final-snapshot') {
      setCurrentStep(totalSteps);
      return;
    }
    // Start animated trace from the beginning (or step 1 immediately)
    setCurrentStep(1);
    setIsPlaying(totalSteps > 1);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const handleTogglePlay = () => {
    if (totalSteps === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (effectiveStep >= totalSteps) {
        setCurrentStep(0);
      }
      setIsPlaying(true);
    }
  };

  const accessedBlock =
    effectiveStep > 0 && effectiveStep <= totalSteps
      ? sequence[effectiveStep - 1]
      : null;

  return (
    <div className="app-shell">
      <HeaderBar
        orgView={orgView}
        onOrgViewChange={handleOrgViewChange}
        displayMode={displayMode}
        onDisplayModeChange={handleDisplayModeChange}
      />

      <div className="workspace">
        <ConfigSidebar
          config={config}
          onConfigChange={handleConfigChange}
          testCase={testCase}
          onTestCaseChange={handleTestCaseChange}
          sequence={sequence}
          customInput={customInput}
          onCustomInputChange={(raw) => {
            setIsPlaying(false);
            setCustomInput(raw);
            setCurrentStep(0);
          }}
          customError={testCase === 'custom' ? parsedCustom.error : null}
          onRegenerateRandom={handleRegenerateRandom}
          currentStep={effectiveStep}
          onRun={handleRun}
          onReset={handleReset}
        />

        <main className="main-content">
          {displayMode === 'step-by-step' ? (
            <PlaybackBar
              currentStep={effectiveStep}
              totalSteps={totalSteps}
              accessedBlock={accessedBlock}
              isPlaying={activePlaying}
              speed={speed}
              onPrev={() => {
                setIsPlaying(false);
                setCurrentStep((s) => Math.max(0, s - 1));
              }}
              onTogglePlay={handleTogglePlay}
              onNext={() => {
                setIsPlaying(false);
                setCurrentStep((s) => Math.min(totalSteps, s + 1));
              }}
              onJumpEnd={() => {
                setIsPlaying(false);
                setCurrentStep(totalSteps);
              }}
              onSpeedChange={setSpeed}
            />
          ) : (
            <div className="card snapshot-banner">
              <span>
                Final Snapshot — Completed all <strong>{totalSteps}</strong>{' '}
                memory block accesses.
              </span>
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => handleDisplayModeChange('step-by-step')}
              >
                Switch to Step-by-Step
              </button>
            </div>
          )}

          <div
            className={`panels-grid ${
              orgView !== 'side-by-side' ? 'panels-grid--single' : ''
            }`}
          >
            {(orgView === 'side-by-side' || orgView === 'dm') && (
              <CachePanel
                title="Direct Mapped (DM)"
                org="dm"
                trace={simulation.dm}
                currentStep={effectiveStep}
              />
            )}
            {(orgView === 'side-by-side' || orgView === 'fa-mru') && (
              <CachePanel
                title="Fully Associative (FA) + MRU"
                org="fa-mru"
                trace={simulation.faMru}
                currentStep={effectiveStep}
              />
            )}
          </div>

          <TraceLogPanel
            result={simulation}
            visibleSteps={effectiveStep}
            filter={traceFilter}
            onFilterChange={setTraceFilter}
          />
        </main>
      </div>
    </div>
  );
}
