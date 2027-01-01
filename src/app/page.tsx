"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback, useId } from "react";
import { createPortal } from "react-dom";
import ManageSections from "./ManageSections";
import {
  ALL_ID,
  DEEP_RESEARCH_ID,
  DEFAULT_SECTIONS,
  getSpinTopics,
  getTopics,
  loadCompleted,
  loadSections,
  loadSkipCompleted,
  saveCompleted,
  saveSections,
  saveSkipCompleted,
  type Section,
} from "./sections";

interface Mode {
  id: string;
  label: string;
  blurb: string;
}

const MODES: Mode[] = [
  {
    id: "general",
    label: "General",
    blurb: "Minimal prep. Try to think quick on your feet.",
  },
  {
    id: "manage",
    label: "Manage",
    blurb: "Add or remove sections and topics to make the spin your own.",
  },
];

const DEEP_RESEARCH_BLURB =
  "Spin a topic, set a research timer, then start the speech timer whenever you're ready.";

const ALL_OPTION = { id: ALL_ID, label: "All", emoji: "🎲" };

const TOTAL_SPIN_MS = 4800;

// Audio Synthesizer
let audioCtx: AudioContext | null = null;
let globalMuted = false;

function getAudioCtx(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function initAudioOnUserGesture() {
  if (!globalMuted && typeof window !== "undefined") {
    try {
      getAudioCtx();
    } catch {
      // ignore
    }
  }
}

function playTone(
  freq: number,
  startTime: number,
  dur: number,
  type: OscillatorType,
  maxGain: number,
  dest: AudioNode
) {
  const ctx = getAudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(maxGain, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.02);
}

function playTick(vol = 1) {
  if (globalMuted || typeof window === "undefined") return;
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    const dur = 0.018;
    const bufLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2200 + Math.random() * 800, now);
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.55 * vol, now + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  } catch {
    // Audio context may not be allowed yet
  }
}

function playChime() {
  if (globalMuted || typeof window === "undefined") return;
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.45;
    master.connect(ctx.destination);
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      playTone(freq, now + idx * 0.07, 0.45, "sine", 0.28, master);
    });
  } catch {
    // Audio context may not be allowed yet
  }
}

function playDone() {
  if (globalMuted || typeof window === "undefined") return;
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    [392, 523.25, 659.25, 784].forEach((freq, idx) => {
      playTone(freq, now + idx * 0.12, 0.55, "triangle", 0.32, master);
    });
    playTone(1046.5, now + 0.55, 0.9, "sine", 0.22, master);
  } catch {
    // Audio context may not be allowed yet
  }
}

// Helpers
function formatDigits(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatDurationText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins && secs) return `${mins} min ${secs} sec`;
  if (mins) return `${mins} min`;
  if (s === 0) return "0 min";
  return `${secs} sec`;
}

function clampSeconds(val: number, minMins: number, maxMins: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  const mins = Math.round(val / 60);
  return Math.min(maxMins, Math.max(minMins, mins)) * 60;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

// The topics a spin flashes through, in order; the last one is where it lands.
// Needs at least two topics, so it can always land on a different one.
function buildReel(topics: string[], current: string): string[] {
  const pool = topics.filter((t) => t !== current);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // The current topic still flashes by, so two topics alternate
  pool.push(current);
  const steps = 70 + Math.floor(Math.random() * 40);
  // Filled from the end: the landing topic is pool[0], never the current one
  return Array.from({ length: steps }, (_, i) => pool[(steps - 1 - i) % pool.length]);
}

function getProgressFraction(remaining: number, total: number): number {
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - remaining / total));
}

// Sub-components
function ModeSwitcher({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled: boolean;
}) {
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIdx = Math.max(0, MODES.findIndex((m) => m.id === value));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextIdx = (activeIdx + 1) % MODES.length;
      onChange(MODES[nextIdx].id);
      btnRefs.current[nextIdx]?.focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prevIdx = (activeIdx - 1 + MODES.length) % MODES.length;
      onChange(MODES[prevIdx].id);
      btnRefs.current[prevIdx]?.focus();
    }
  };

  return (
    <div
      className={`mode-switch ${disabled ? "is-disabled" : ""}`}
      role="radiogroup"
      aria-label="Practice mode"
      onKeyDown={handleKeyDown}
    >
      <span
        className="mode-thumb"
        aria-hidden="true"
        style={{ "--i": activeIdx } as React.CSSProperties}
      />
      {MODES.map((mode, idx) => {
        const isActive = mode.id === value;
        return (
          <button
            key={mode.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={disabled}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            className={`mode-option ${isActive ? "is-active" : ""}`}
            onClick={() => onChange(mode.id)}
          >
            <span className="mode-label">{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function NicheSelect({
  sections,
  value,
  onChange,
  disabled,
}: {
  sections: Section[];
  value: string;
  onChange: (val: string) => void;
  disabled: boolean;
}) {
  const options = [ALL_OPTION, ...sections];
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const listboxId = useId();

  const selectedIdx = Math.max(
    0,
    options.findIndex((n) => n.id === value)
  );
  const currentNiche = options[selectedIdx];

  const closeMenu = (refocus = false) => {
    setIsOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const selectOption = (idx: number) => {
    onChange(options[idx].id);
    closeMenu(true);
  };

  useEffect(() => {
    if (isOpen) {
      optionRefs.current[highlightIdx]?.focus();
    }
  }, [isOpen, highlightIdx]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (disabled) setIsOpen(false);
  }, [disabled]);

  return (
    <div className={`niche-select ${isOpen ? "is-open" : ""}`} ref={containerRef}>
      <button
        type="button"
        className="niche-trigger"
        ref={triggerRef}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        onClick={() => {
          setHighlightIdx(selectedIdx);
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightIdx(selectedIdx);
            setIsOpen(true);
          }
        }}
      >
        <span className="niche-emoji" aria-hidden="true">
          {currentNiche.emoji}
        </span>
        <span className="niche-label">{currentNiche.label}</span>
        <span className="niche-caret" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          className="niche-menu"
          role="listbox"
          aria-label="Topic section"
          onKeyDown={(e) => {
            switch (e.key) {
              case "ArrowDown":
                e.preventDefault();
                setHighlightIdx((idx) => (idx + 1) % options.length);
                break;
              case "ArrowUp":
                e.preventDefault();
                setHighlightIdx(
                  (idx) =>
                    (idx - 1 + options.length) %
                    options.length
                );
                break;
              case "Home":
                e.preventDefault();
                setHighlightIdx(0);
                break;
              case "End":
                e.preventDefault();
                setHighlightIdx(options.length - 1);
                break;
              case "Enter":
              case " ":
                e.preventDefault();
                selectOption(highlightIdx);
                break;
              case "Escape":
                e.preventDefault();
                closeMenu(true);
                break;
              case "Tab":
                closeMenu(false);
                break;
            }
          }}
        >
          {options.map((niche, idx) => {
            const isSelected = niche.id === value;
            return (
              <div
                key={niche.id}
                role="option"
                aria-selected={isSelected}
                tabIndex={idx === highlightIdx ? 0 : -1}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                className={`niche-option ${isSelected ? "is-active" : ""}`}
                onClick={() => selectOption(idx)}
              >
                <span className="niche-emoji" aria-hidden="true">
                  {niche.emoji}
                </span>
                <span className="niche-label">{niche.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SectionProgress({ done, total }: { done: number; total: number }) {
  return (
    <div className="section-progress">
      <div
        className="section-progress-track"
        role="progressbar"
        aria-label="Topics completed"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${done} of ${total} completed`}
      >
        <div
          className="section-progress-fill"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <p className="section-progress-text" aria-hidden="true">
        {done} of {total} completed
      </p>
    </div>
  );
}

function DurationSliderField({
  label,
  hint,
  minutes,
  min,
  max,
  onChangeMinutes,
}: {
  label: string;
  hint?: string;
  minutes: number;
  min: number;
  max: number;
  onChangeMinutes: (val: number) => void;
}) {
  const id = useId();
  return (
    <div className="duration-field">
      <div className="duration-head">
        <label className="duration-label" htmlFor={id}>
          {label}
        </label>
        <span className="duration-value" aria-live="polite">
          {formatDurationText(minutes * 60)}
        </span>
      </div>
      <input
        id={id}
        className="duration-slider"
        type="range"
        min={min}
        max={max}
        step={1}
        value={minutes}
        onChange={(e) => onChangeMinutes(Number(e.target.value))}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={minutes}
        aria-valuetext={formatDurationText(minutes * 60)}
      />
      <div className="duration-ends" aria-hidden="true">
        <span>{min} min</span>
        <span>{max} min</span>
      </div>
      {hint && <p className="duration-hint">{hint}</p>}
    </div>
  );
}

function SettingsModal({
  speechSeconds,
  researchSeconds,
  onChangeSpeech,
  onChangeResearch,
  muted,
  onChangeMuted,
  disabled,
  onOpenChange,
}: {
  speechSeconds: number;
  researchSeconds: number;
  onChangeSpeech: (sec: number) => void;
  onChangeResearch: (sec: number) => void;
  muted: boolean;
  onChangeMuted: (val: boolean) => void;
  disabled: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const titleId = useId();
  const muteCheckId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
    triggerRef.current?.focus();
  }, [onOpenChange]);

  const openModal = () => {
    setIsOpen(true);
    onOpenChange?.(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, closeModal]);

  useEffect(() => {
    if (disabled) {
      setIsOpen(false);
      onOpenChange?.(false);
    }
  }, [disabled, onOpenChange]);

  const speechMins = Math.round(speechSeconds / 60);
  const researchMins = Math.round(researchSeconds / 60);

  return (
    <div className={`settings ${isOpen ? "is-open" : ""}`}>
      <button
        type="button"
        className="settings-trigger"
        ref={triggerRef}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-label="Settings"
        title="Settings"
        onClick={() => (isOpen ? closeModal() : openModal())}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" />
          <path d="M19.4 13.05a7.4 7.4 0 0 0 0-2.1l1.7-1.32a.55.55 0 0 0 .13-.7l-1.7-2.94a.55.55 0 0 0-.66-.24l-2 .8a7.6 7.6 0 0 0-1.82-1.05l-.3-2.13A.55.55 0 0 0 14.2 3h-4.4a.55.55 0 0 0-.55.46l-.3 2.13a7.6 7.6 0 0 0-1.82 1.05l-2-.8a.55.55 0 0 0-.66.24L2.77 8.93a.55.55 0 0 0 .13.7L4.6 10.95a7.4 7.4 0 0 0 0 2.1l-1.7 1.32a.55.55 0 0 0-.13.7l1.7 2.94c.14.25.43.35.66.24l2-.8c.55.42 1.16.76 1.82 1.05l.3 2.13c.05.26.28.46.55.46h4.4c.27 0 .5-.2.55-.46l.3-2.13c.66-.29 1.27-.63 1.82-1.05l2 .8c.23.11.52 0 .66-.24l1.7-2.94a.55.55 0 0 0-.13-.7l-1.7-1.32Z" />
        </svg>
      </button>

      {isOpen &&
        mounted &&
        createPortal(
          <div
            className="settings-overlay"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div
              className="settings-panel"
              id={panelId}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              ref={panelRef}
            >
              <header className="settings-panel-head">
                <h2 className="settings-panel-title" id={titleId}>
                  Settings
                </h2>
                <p className="settings-panel-blurb">
                  Timer lengths in whole minutes.
                </p>
              </header>

              <DurationSliderField
                label="Speech"
                minutes={speechMins}
                min={1}
                max={10}
                onChangeMinutes={(m) => onChangeSpeech(m * 60)}
              />

              <DurationSliderField
                label="Research"
                hint="Deep research only"
                minutes={researchMins}
                min={1}
                max={60}
                onChangeMinutes={(m) => onChangeResearch(m * 60)}
              />

              <div className="settings-mute">
                <input
                  id={muteCheckId}
                  type="checkbox"
                  checked={muted}
                  onChange={(e) => onChangeMuted(e.target.checked)}
                />
                <label htmlFor={muteCheckId}>Mute sound effects</label>
              </div>

              <p className="settings-note">Saved for next time.</p>

              <button
                type="button"
                className="btn primary settings-done"
                onClick={closeModal}
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

// Main Page Component
export default function UnrevisedApp() {
  const [mode, setMode] = useState<string>("general");
  const [sections, setSections] = useState<Section[]>(DEFAULT_SECTIONS);
  const [nicheId, setNicheId] = useState<string>(ALL_ID);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [skipCompleted, setSkipCompleted] = useState<boolean>(true);

  const [speechDuration, setSpeechDuration] = useState<number>(60);
  const [researchDuration, setResearchDuration] = useState<number>(600);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Topics
  const isDeepResearch = nicheId === DEEP_RESEARCH_ID;
  const topicList = useMemo(() => getTopics(sections, nicheId), [sections, nicheId]);
  const spinTopics = useMemo(
    () => getSpinTopics(topicList, completed, skipCompleted),
    [topicList, completed, skipCompleted]
  );

  const [currentTopic, setCurrentTopic] = useState<string>(topicList[0]);
  const [landedTopic, setLandedTopic] = useState<string | null>(topicList[0]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [tickKey, setTickKey] = useState<number>(0);

  // Timer states: "idle" | "research" | "ready" | "speech" | "done"
  const [timerState, setTimerState] = useState<"idle" | "research" | "ready" | "speech" | "done">("idle");
  const [timeRemaining, setTimeRemaining] = useState<number>(speechDuration);

  const animationFrameRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const overlayActionButtonRef = useRef<HTMLButtonElement>(null);

  // Local storage restoration
  useEffect(() => {
    const savedSections = loadSections() ?? DEFAULT_SECTIONS;
    const savedCompleted = loadCompleted();
    const savedSkip = loadSkipCompleted();
    setSections(savedSections);
    setCompleted(savedCompleted);
    setSkipCompleted(savedSkip);
    const firstTopic = getSpinTopics(
      getTopics(savedSections, ALL_ID),
      savedCompleted,
      savedSkip
    )[0];
    setCurrentTopic(firstTopic ?? "");
    setLandedTopic(firstTopic ?? null);
    try {
      const savedSpeech = localStorage.getItem("unprompted:speech");
      if (savedSpeech !== null) {
        const val = Number(savedSpeech);
        if (Number.isFinite(val)) setSpeechDuration(clampSeconds(val, 1, 10, 60));
      }
      const savedResearch = localStorage.getItem("unprompted:research");
      if (savedResearch !== null) {
        const val = Number(savedResearch);
        if (Number.isFinite(val)) setResearchDuration(clampSeconds(val, 1, 60, 600));
      }
      const savedMuted = localStorage.getItem("unprompted:muted");
      if (savedMuted !== null) {
        const isM = savedMuted === "true";
        setIsMuted(isM);
        globalMuted = isM;
      }
    } catch {
      // Local storage may not be accessible
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("unprompted:speech", String(speechDuration));
    } catch {}
  }, [speechDuration]);

  useEffect(() => {
    try {
      localStorage.setItem("unprompted:research", String(researchDuration));
    } catch {}
  }, [researchDuration]);

  useEffect(() => {
    try {
      globalMuted = isMuted;
      localStorage.setItem("unprompted:muted", String(isMuted));
    } catch {}
  }, [isMuted]);

  useEffect(() => {
    if (timerState === "idle") {
      setTimeRemaining(speechDuration);
    }
  }, [timerState, speechDuration]);

  // Clean timer intervals on unmount
  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) window.cancelAnimationFrame(animationFrameRef.current);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      stopTimer();
    };
  }, [stopTimer]);

  // Show a random topic, or none when the list is empty
  const pickNewRandomTopic = (topics: string[]) => {
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    setCurrentTopic(randomTopic ?? "");
    setLandedTopic(randomTopic ?? null);
  };

  // Replace the shown topic if it can no longer be spun
  const syncTopic = (topics: string[]) => {
    if (!topics.includes(currentTopic)) pickNewRandomTopic(topics);
  };

  const handleNicheChange = (newNicheId: string) => {
    if (isSpinning || timerState !== "idle") return;
    setNicheId(newNicheId);
    pickNewRandomTopic(
      getSpinTopics(getTopics(sections, newNicheId), completed, skipCompleted)
    );
  };

  const handleModeChange = (newModeId: string) => {
    if (isSpinning || timerState !== "idle" || newModeId === mode) return;
    setMode(newModeId);
  };

  const handleSectionsChange = (next: Section[]) => {
    setSections(next);
    saveSections(next);
    // Fall back to All if the selected section was just removed
    const nextNicheId = next.some((n) => n.id === nicheId) ? nicheId : ALL_ID;
    setNicheId(nextNicheId);
    syncTopic(getSpinTopics(getTopics(next, nextNicheId), completed, skipCompleted));
  };

  const setTopicCompleted = (topic: string, isCompleted: boolean) => {
    const next = new Set(completed);
    if (isCompleted) next.add(topic);
    else next.delete(topic);
    setCompleted(next);
    saveCompleted(next);
    syncTopic(getSpinTopics(topicList, next, skipCompleted));
  };

  const handleSkipCompletedChange = (skip: boolean) => {
    setSkipCompleted(skip);
    saveSkipCompleted(skip);
    syncTopic(getSpinTopics(topicList, completed, skip));
  };

  // Spinning logic
  const handleSpin = useCallback(() => {
    if (isSpinning || timerState !== "idle" || spinTopics.length < 2) return;
    initAudioOnUserGesture();
    setIsSpinning(true);
    setLandedTopic(null);

    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    const reel = buildReel(spinTopics, currentTopic);
    const landingTopic = reel[reel.length - 1];

    const startTime = performance.now();
    let lastStep = -1;
    let finished = false;

    const finishSpin = () => {
      if (finished) return;
      finished = true;
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      setCurrentTopic(landingTopic);
      setLandedTopic(landingTopic);
      setIsSpinning(false);
      playChime();
    };

    const stepFrame = (time: number) => {
      const progress = Math.min(1, (time - startTime) / TOTAL_SPIN_MS);
      const eased = easeOutCubic(progress);
      const currentStep = Math.min(reel.length - 1, Math.floor(eased * reel.length));

      if (currentStep !== lastStep) {
        setCurrentTopic(reel[currentStep]);
        setTickKey((k) => k + 1);
        playTick(1 - progress * 0.6);
        lastStep = currentStep;
      }

      if (progress < 1) {
        animationFrameRef.current = window.requestAnimationFrame(stepFrame);
      } else {
        finishSpin();
      }
    };

    animationFrameRef.current = window.requestAnimationFrame(stepFrame);
    timeoutRef.current = window.setTimeout(finishSpin, TOTAL_SPIN_MS + 300);
  }, [isSpinning, timerState, spinTopics, currentTopic]);

  // Timer countdown
  const startTimerCountdown = useCallback(
    (seconds: number, onComplete: () => void) => {
      stopTimer();
      setTimeRemaining(seconds);
      const endTime = Date.now() + seconds * 1000;
      timerIntervalRef.current = window.setInterval(() => {
        const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        setTimeRemaining(remaining);
        if (remaining <= 0) {
          stopTimer();
          onComplete();
        }
      }, 100);
    },
    [stopTimer]
  );

  const startSpeechPhase = useCallback(() => {
    setTimerState("speech");
    startTimerCountdown(speechDuration, () => {
      setTimerState("done");
      playDone();
    });
  }, [startTimerCountdown, speechDuration]);

  const handleStartTimer = () => {
    if (!landedTopic || isSpinning || timerState !== "idle") return;
    initAudioOnUserGesture();
    if (isDeepResearch) {
      setTimerState("research");
      startTimerCountdown(researchDuration, () => {
        stopTimer();
        setTimerState("ready");
        setTimeRemaining(speechDuration);
        playDone();
      });
    } else {
      startSpeechPhase();
    }
  };

  const handleDoneResearching = () => {
    stopTimer();
    setTimerState("ready");
    setTimeRemaining(speechDuration);
    playChime();
  };

  const handleCloseTimer = useCallback(() => {
    stopTimer();
    setTimerState("idle");
    setTimeRemaining(speechDuration);
  }, [stopTimer, speechDuration]);

  const handleMarkComplete = () => {
    if (landedTopic) setTopicCompleted(landedTopic, true);
    handleCloseTimer();
  };

  // Global keydown (Escape to close timer modal)
  useEffect(() => {
    if (timerState === "idle") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCloseTimer();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [timerState, handleCloseTimer]);

  useEffect(() => {
    if (timerState !== "idle") {
      overlayActionButtonRef.current?.focus();
    }
  }, [timerState]);

  // Computations for view
  const isTimerOpen = timerState !== "idle";
  const isControlsDisabled = isSpinning || isTimerOpen;
  const isModalOrTimerOpen = isTimerOpen || isSettingsOpen;

  const isResearchMode = timerState === "research";
  const isSpeechOrDone = timerState === "speech" || timerState === "done";
  const progressPercent =
    timerState === "ready"
      ? 0
      : isTimerOpen
      ? getProgressFraction(timeRemaining, isResearchMode ? researchDuration : speechDuration)
      : 0;


  const dialogAriaLabel = isResearchMode
    ? "Research timer"
    : timerState === "ready"
    ? "Ready to speak"
    : "Speech timer";

  const timerStatusText = isResearchMode
    ? "Research."
    : timerState === "ready"
    ? "Research done."
    : timerState === "done"
    ? "Time."
    : "Speak.";

  // On All, say where the topic came from (a topic can be in more than one section)
  const topicSource =
    nicheId === ALL_ID && landedTopic
      ? sections
          .filter((n) => n.topics.includes(landedTopic))
          .map((n) => n.label)
          .join(" & ")
      : "";
  const topicHeading = topicSource ? `Your topic from ${topicSource}` : "Your topic";

  const completedCount = topicList.filter((t) => completed.has(t)).length;
  const isAllCompleted = topicList.length > 0 && spinTopics.length === 0;
  const isLandedCompleted = landedTopic !== null && completed.has(landedTopic);

  const secondaryActionLabel =
    isDeepResearch
      ? `Start ${formatDurationText(researchDuration)} research`
      : `Start ${formatDurationText(speechDuration)} timer`;

  return (
    <div className="page">
      {/* Ambient background glow & soft grain texture */}
      <div className="atmosphere" aria-hidden="true" />

      {/* Brand Header */}
      <header className="brand" inert={isModalOrTimerOpen ? true : undefined}>
        <p className="brand-mark">Unrevised</p>
        <h1 className="brand-line">
          made by{" "}
          <a
            className="brand-link"
            href="https://www.instagram.com/gaurav7.k/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="@gaurav7.k on Instagram"
          >
            <svg
              className="brand-link-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4.2" />
              <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
            </svg>
            <span>@gaurav7.k</span>
          </a>
        </h1>
      </header>

      {/* Main Content Stage */}
      <main className="stage">
        <div className="stage-body" inert={isModalOrTimerOpen ? true : undefined}>
          <div className="controls">
            <ModeSwitcher
              value={mode}
              onChange={handleModeChange}
              disabled={isControlsDisabled}
            />
            <p className="mode-blurb">
              {mode === "general" && isDeepResearch
                ? DEEP_RESEARCH_BLURB
                : MODES.find((m) => m.id === mode)?.blurb}
            </p>
            {mode === "general" && (
              <NicheSelect
                sections={sections}
                value={nicheId}
                onChange={handleNicheChange}
                disabled={isControlsDisabled}
              />
            )}
            {mode === "general" && topicList.length > 0 && (
              <SectionProgress done={completedCount} total={topicList.length} />
            )}
          </div>

          {mode === "manage" ? (
            <ManageSections
              sections={sections}
              onChange={handleSectionsChange}
              completed={completed}
              onCompletedChange={setTopicCompleted}
              skipCompleted={skipCompleted}
              onSkipCompletedChange={handleSkipCompletedChange}
            />
          ) : (
            <section
              className={`reel ${isSpinning ? "is-spinning" : ""} ${
                landedTopic ? "is-landed" : ""
              }`}
            >
              <p className="reel-eyebrow">
                {isSpinning ? "Drawing…" : landedTopic ? topicHeading : isAllCompleted ? "All topics completed" : "No topics yet"}
              </p>
              <p className="reel-phrase" key={tickKey}>
                {currentTopic || (isAllCompleted ? "Well done!" : "Add some in Manage")}
              </p>
              {isAllCompleted && (
                <p className="mode-blurb">
                  To practise them again, turn off “Skip completed topics” in Manage.
                </p>
              )}
            </section>
          )}

          <p className="sr-only" aria-live="polite">
            {landedTopic ? `${topicHeading}: ${landedTopic}` : ""}
          </p>
        </div>

        {/* Buttons & Settings action row */}
        {mode === "general" && (
          <div className="actions">
            <div
              className="actions-main"
              inert={isModalOrTimerOpen ? true : undefined}
            >
              <button
                type="button"
                className="btn primary"
                onClick={handleSpin}
                disabled={isControlsDisabled || spinTopics.length < 2}
              >
                {isSpinning
                  ? "Spinning…"
                  : spinTopics.length === 1
                  ? "Only one topic left"
                  : landedTopic
                  ? "Spin again"
                  : "Spin"}
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={handleStartTimer}
                disabled={!landedTopic || isControlsDisabled}
              >
                {secondaryActionLabel}
              </button>
            </div>

            <SettingsModal
              speechSeconds={speechDuration}
              researchSeconds={researchDuration}
              onChangeSpeech={setSpeechDuration}
              onChangeResearch={setResearchDuration}
              muted={isMuted}
              onChangeMuted={setIsMuted}
              disabled={isControlsDisabled}
              onOpenChange={setIsSettingsOpen}
            />
          </div>
        )}
      </main>

      {/* Full-screen immersive timer overlay */}
      {isTimerOpen && (
        <div
          className={`timer-overlay ${
            timerState === "done" ? "is-done" : "is-live"
          } ${isResearchMode ? "is-research" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={dialogAriaLabel}
        >
          <div className="timer-overlay-inner">
            {landedTopic && <p className="timer-topic">{landedTopic}</p>}
            {isResearchMode && <p className="timer-phase">Researching</p>}

            <div
              className="timer-ring"
              style={{ "--p": progressPercent } as React.CSSProperties}
              role="timer"
            >
              <span className="timer-digits">
                {formatDigits(timeRemaining)}
              </span>
            </div>

            <p className="timer-status" aria-live="polite">
              {timerStatusText}
            </p>

            {timerState === "ready" && (
              <p className="timer-next">
                Up next: {formatDurationText(speechDuration)} to speak.
              </p>
            )}

            <div className="timer-actions">
              {isResearchMode && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={handleDoneResearching}
                  ref={overlayActionButtonRef}
                >
                  Done researching
                </button>
              )}
              {timerState === "ready" && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={startSpeechPhase}
                  ref={overlayActionButtonRef}
                >
                  I&apos;m ready to speak
                </button>
              )}
              {timerState === "done" && (
                <button
                  type="button"
                  className="btn primary"
                  onClick={handleMarkComplete}
                  disabled={isLandedCompleted}
                >
                  {isLandedCompleted ? "Completed" : "Mark as complete"}
                </button>
              )}
              <button
                type="button"
                className={`btn ${timerState === "done" ? "secondary" : "ghost"}`}
                onClick={handleCloseTimer}
                ref={isSpeechOrDone ? overlayActionButtonRef : undefined}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
