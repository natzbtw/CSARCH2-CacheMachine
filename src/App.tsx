import { useEffect, useMemo, useRef, useState } from 'react';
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
import { SolutionStrip } from './components/SolutionStrip';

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

  // A #step=N link opens the default run at step N (handy for demos)
  const [currentStep, setCurrentStep] = useState<number>(() => {
    const step = Number(
      new URLSearchParams(window.location.hash.slice(1)).get('step'),
    );
    return Number.isInteger(step) && step > 0 ? step : 0;
  });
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

  const handleSeek = (step: number) => {
    setIsPlaying(false);
    setCurrentStep(Math.max(0, Math.min(totalSteps, step)));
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

  const handleSeekRef = useRef(handleSeek);
  const togglePlayRef = useRef(handleTogglePlay);
  useEffect(() => {
    handleSeekRef.current = handleSeek;
    togglePlayRef.current = handleTogglePlay;
  });

  // Keyboard stepping: ←/→ step, Space play/pause, Home/End jump
  useEffect(() => {
    if (displayMode !== 'step-by-step') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest('input, textarea, select') || target.isContentEditable)
      ) {
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const keys: Record<string, () => void> = {
        ArrowRight: () => handleSeekRef.current(effectiveStep + 1),
        ArrowLeft: () => handleSeekRef.current(effectiveStep - 1),
        Home: () => handleSeekRef.current(0),
        End: () => handleSeekRef.current(totalSteps),
        ' ': () => togglePlayRef.current(),
      };
      const action = keys[e.key];
      if (!action) return;
      if (e.key === ' ' && target?.closest('button')) return;
      e.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [displayMode, effectiveStep, totalSteps]);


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
        />

        <main className="main-content">
          {displayMode === 'step-by-step' ? (
            <PlaybackBar
              currentStep={effectiveStep}
              totalSteps={totalSteps}
              isPlaying={activePlaying}
              speed={speed}
              onSeek={handleSeek}
              onTogglePlay={handleTogglePlay}
              onSpeedChange={setSpeed}
            />
          ) : (
            <div className="transport transport--snapshot">
              <span>
                Showing the cache after all{' '}
                <strong className="num">{totalSteps}</strong> accesses.
              </span>
              <button
                type="button"
                className="btn"
                onClick={() => handleDisplayModeChange('step-by-step')}
              >
                Step through instead
              </button>
            </div>
          )}

          <SolutionStrip
            simulation={simulation}
            currentStep={effectiveStep}
            orgView={orgView}
            displayMode={displayMode}
          />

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
