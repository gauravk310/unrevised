"use client";

import React, { useState, useEffect, useRef, useCallback, useId } from "react";
import { createPortal } from "react-dom";

// Types & Data Structures
interface Niche {
  id: string;
  label: string;
  emoji: string;
  topics: string[];
}

interface Mode {
  id: string;
  label: string;
  emoji: string;
  blurb: string;
}

const NICHES: Niche[] = [
  {
    id: "general",
    label: "General",
    emoji: "✦",
    topics: [
      "Nostalgia",
      "Comfort Zone",
      "Muscle Memory",
      "Commute",
      "Spam Call",
      "Voicemail",
      "Doorbell",
      "Hand-Me-Down",
      "Bookshelf",
      "Junk Drawer",
      "Brainrot",
      "Mirrors",
      "Waiting Room",
      "Autocorrect",
      "Group Chat",
      "Leftovers",
      "Traffic Light",
    ],
  },
  {
    id: "deep-research",
    label: "Deep Research",
    emoji: "🔎",
    topics: [
      "The Ben Franklin effect",
      "The illusion of transparency",
      "Affective forecasting (impact bias)",
      "The focusing illusion",
      "The end-of-history illusion",
      "Ironic process theory",
      "Affect labeling",
      "Schelling points",
      "Tit-for-tat (and why nice strategies win)",
      "The war of attrition",
      "Costly signaling",
      "The volunteer's dilemma",
      "The stag hunt",
      "The ostrich effect",
      "The house money effect",
      "The compromise effect",
      "The denomination effect",
      "The prosecutor's fallacy",
      "Simpson's paradox",
      "Berkson's paradox",
      "The law of small numbers",
      "The false positive paradox",
      "The Lindy effect",
    ],
  },
  {
    id: "personal-finance",
    label: "Personal finance",
    emoji: "💰",
    topics: [
      "Emergency fund",
      "Compound interest",
      "Lifestyle creep",
      "Sunk cost",
      "Opportunity cost",
      "Net worth",
      "Cash flow",
      "High-interest debt",
      "Rainy day",
      "Diversification",
      "Dollar-cost averaging",
      "Liquidity",
      "Burn rate",
      "Safety net",
      "Credit score",
      "Time value of money",
      "Risk tolerance",
      "Idle cash",
      "Subscription trap",
      "Financial runway",
      "Delayed gratification",
    ],
  },
  {
    id: "entrepreneurship",
    label: "Entrepreneurship",
    emoji: "🚀",
    topics: [
      "Skin in the game",
      "First customer",
      "Cash is oxygen",
      "Founder mode",
      "Saying no",
      "Distribution",
      "Unit economics",
      "Moat",
      "Bootstrapping",
      "Product-market fit",
      "Reputation capital",
      "Sweat equity",
      "Hustle vs leverage",
      "Solo founder",
      "Building in public",
      "Fail fast",
      "Customer obsession",
      "Pivoting",
      "Trust as currency",
      "Overnight success myth",
      "Side hustle ceiling",
      "Ship imperfect",
    ],
  },
  {
    id: "startups",
    label: "Startups",
    emoji: "🌱",
    topics: [
      "Minimum viable product",
      "Runway",
      "Seed round",
      "Growth hacking",
      "Churn",
      "Network effects",
      "Burn rate",
      "Traction",
      "Pivot",
      "Founder-market fit",
      "Beachhead market",
      "Viral loop",
      "Demo day",
      "Product debt",
      "Early adopters",
      "Scaling prematurely",
      "Acqui-hire",
      "Moonshot",
      "Zero to one",
    ],
  },
  {
    id: "tech-ai",
    label: "Tech / AI",
    emoji: "🤖",
    topics: [
      "Black box",
      "Training data",
      "Prompt engineering",
      "Hallucination",
      "Model drift",
      "Latency",
      "API call",
      "Open source",
      "Fine-tuning",
      "Context window",
      "Automation bias",
      "Data moat",
      "Edge case",
      "Tech debt",
      "Single point of failure",
      "Cloud vs local",
      "Inference cost",
      "Synthetic data",
      "Feedback loop",
      "Zero-shot",
      "Attention mechanism",
      "Agentic workflow",
    ],
  },
  {
    id: "fitness",
    label: "Fitness",
    emoji: "💪",
    topics:
      "Progressive overload.Rest day.Muscle memory.Form over ego.Plateau.Warm-up.Consistency beats intensity.Deload week.Range of motion.Recovery debt.Personal record.Body composition.Cardio base.Mobility.Soreness as signal.Showing up.Breathing under load.Mind-muscle connection.Volume vs intensity.Habit stacking.Gym intimidation.Maintenance phase.Functional strength.Sleep as training.Accountability partner.Beginner gains.Long-term athlete".split(
        "."
      ),
  },
  {
    id: "nutrition",
    label: "Nutrition",
    emoji: "🥗",
    topics: [
      "Empty calories",
      "Protein",
      "Hydration",
      "Meal prep",
      "Craving vs hunger",
      "Micronutrients",
      "Fiber",
      "Blood sugar spike",
      "Mindful eating",
      "Whole foods",
      "Gut health",
      "Cheat meals",
      "Emotional eating",
      "Sustainable deficit",
      "Breakfast ritual",
      "Late-night snack",
      "Ultra-processed",
      "Eating enough",
      "Color on the plate",
      "Social eating",
      "Meal timing",
      "Supplements",
      "Home cooking",
      "Energy availability",
    ],
  },
  {
    id: "productivity",
    label: "Productivity",
    emoji: "⚡",
    topics: [
      "Deep work",
      "Context switching",
      "Inbox zero",
      "Time boxing",
      "Parkinson's law",
      "Two-minute rule",
      "Batching",
      "Energy management",
      "Done is better",
      "Open loops",
      "Focus mode",
      "Meeting tax",
      "Single-tasking",
      "Morning pages",
      "Shutdown ritual",
      "Second brain",
      "Procrastination",
      "Friction removal",
      "Attention residue",
      "Protected hours",
      "Output over hours",
      "Distraction diet",
    ],
  },
  {
    id: "history",
    label: "History",
    emoji: "📜",
    topics:
      "Fall of the Berlin Wall.Moon landing.Invention of the printing press.Signing of the Magna Carta.Storming of the Bastille.First Olympic Games.Discovery of penicillin.Wright brothers' first flight.Fall of Constantinople.Boston Tea Party.March on Washington.Opening of the Silk Road.Chernobyl disaster.Completion of the Great Wall.Treaty of Versailles.First photograph.Suez Canal opening.Abolition of slavery in Britain.Launch of Sputnik.Renaissance in Florence.Stock market crash of 1929.Nelson Mandela's release.Building of the pyramids.First women's suffrage victory.Atomic bomb on Hiroshima.Voyages of Zheng He.Fall of the Roman Empire.Invention of the internet".split(
        "."
      ),
  },
  {
    id: "literature",
    label: "Literature",
    emoji: "📚",
    topics: [
      "1984",
      "Moby-Dick",
      "Pride and Prejudice",
      "One Hundred Years of Solitude",
      "The Great Gatsby",
      "Crime and Punishment",
      "To Kill a Mockingbird",
      "Brave New World",
      "The Odyssey",
      "Frankenstein",
      "Don Quixote",
      "Beloved",
      "The Catcher in the Rye",
      "War and Peace",
      "Slaughterhouse-Five",
      "Ernest Hemingway",
      "Franz Kafka",
      "Fyodor Dostoevsky",
      "Edgar Allan Poe",
      "James Joyce",
      "Emily Dickinson",
      "Mark Twain",
    ],
  },
];

const MODES: Mode[] = [
  {
    id: "off-the-cuff",
    label: "Off the cuff",
    emoji: "🧠",
    blurb: "Minimal prep. Try to think quick on your feet.",
  },
  {
    id: "deep-research",
    label: "Deep research",
    emoji: "🔍",
    blurb:
      "Spin a topic, set a research timer, then start the speech timer whenever you're ready.",
  },
];

const DEEP_RESEARCH_ID = "deep-research";
const NON_RESEARCH_NICHES = NICHES.filter((n) => n.id !== DEEP_RESEARCH_ID);
const DEEP_RESEARCH_NICHE =
  NICHES.find((n) => n.id === DEEP_RESEARCH_ID) || NICHES[0];

const SPEECH_STAGES = ["What?", "So what?", "Now what?"];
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

function calcSpin(currentIdx: number, total: number, rand = Math.random) {
  const extraCycles = 3 + Math.floor(rand() * 3);
  const offset = total > 1 ? 1 + Math.floor(rand() * (total - 1)) : 0;
  const totalSteps = extraCycles * total + offset;
  return {
    totalSteps,
    landIndex: (currentIdx + totalSteps) % total,
  };
}

function getSpeechStageIndex(remaining: number, total: number, isDone: boolean): number {
  if (isDone || total <= 0) return SPEECH_STAGES.length;
  const elapsed = total - remaining;
  const third = total / SPEECH_STAGES.length;
  if (elapsed >= third * 2) return 3;
  if (elapsed >= third) return 2;
  return 1;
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
            <span className="mode-emoji" aria-hidden="true">
              {mode.emoji}
            </span>
            <span className="mode-label">{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function NicheSelect({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const listboxId = useId();

  const selectedIdx = Math.max(
    0,
    NON_RESEARCH_NICHES.findIndex((n) => n.id === value)
  );
  const currentNiche = NON_RESEARCH_NICHES[selectedIdx] || NON_RESEARCH_NICHES[0];

  const closeMenu = (refocus = false) => {
    setIsOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const selectOption = (idx: number) => {
    onChange(NON_RESEARCH_NICHES[idx].id);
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
          aria-label="Topic niche"
          onKeyDown={(e) => {
            switch (e.key) {
              case "ArrowDown":
                e.preventDefault();
                setHighlightIdx((idx) => (idx + 1) % NON_RESEARCH_NICHES.length);
                break;
              case "ArrowUp":
                e.preventDefault();
                setHighlightIdx(
                  (idx) =>
                    (idx - 1 + NON_RESEARCH_NICHES.length) %
                    NON_RESEARCH_NICHES.length
                );
                break;
              case "Home":
                e.preventDefault();
                setHighlightIdx(0);
                break;
              case "End":
                e.preventDefault();
                setHighlightIdx(NON_RESEARCH_NICHES.length - 1);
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
          {NON_RESEARCH_NICHES.map((niche, idx) => {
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
export default function UnpromptedApp() {
  const [mode, setMode] = useState<string>("off-the-cuff");
  const [nicheId, setNicheId] = useState<string>("general");

  const [speechDuration, setSpeechDuration] = useState<number>(60);
  const [researchDuration, setResearchDuration] = useState<number>(600);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Topics
  const activeNiche = mode === "deep-research" ? DEEP_RESEARCH_NICHE : (NICHES.find((n) => n.id === nicheId) || NICHES[0]);
  const topicList = activeNiche.topics;

  const [currentTopic, setCurrentTopic] = useState<string>(() => topicList[0] || "Nostalgia");
  const [landedTopic, setLandedTopic] = useState<string | null>(() => topicList[0] || "Nostalgia");
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [tickKey, setTickKey] = useState<number>(0);

  // Timer states: "idle" | "research" | "ready" | "speech" | "done"
  const [timerState, setTimerState] = useState<"idle" | "research" | "ready" | "speech" | "done">("idle");
  const [timeRemaining, setTimeRemaining] = useState<number>(speechDuration);

  const animationFrameRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const currentTopicIndexRef = useRef<number>(0);
  const topicListRef = useRef<string[]>(topicList);
  topicListRef.current = topicList;
  const overlayActionButtonRef = useRef<HTMLButtonElement>(null);

  // Local storage restoration
  useEffect(() => {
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

  // Pick initial random topic
  const pickNewRandomTopic = (topics: string[]) => {
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    const idx = Math.max(0, topics.indexOf(randomTopic));
    currentTopicIndexRef.current = idx;
    setCurrentTopic(randomTopic);
    setLandedTopic(randomTopic);
  };

  const handleNicheChange = (newNicheId: string) => {
    if (isSpinning || timerState !== "idle") return;
    setNicheId(newNicheId);
    const targetNiche = NICHES.find((n) => n.id === newNicheId) || NICHES[0];
    pickNewRandomTopic(targetNiche.topics);
  };

  const handleModeChange = (newModeId: string) => {
    if (isSpinning || timerState !== "idle" || newModeId === mode) return;
    setMode(newModeId);
    const targetNiche = newModeId === "deep-research" ? DEEP_RESEARCH_NICHE : (NICHES.find((n) => n.id === nicheId) || NICHES[0]);
    pickNewRandomTopic(targetNiche.topics);
  };

  // Spinning logic
  const handleSpin = useCallback(() => {
    if (isSpinning || timerState !== "idle") return;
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

    const currentTopics = topicListRef.current;
    const totalCount = currentTopics.length;
    const startIndex = currentTopicIndexRef.current % totalCount;
    const { totalSteps, landIndex } = calcSpin(startIndex, totalCount);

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
      currentTopicIndexRef.current = landIndex;
      setCurrentTopic(currentTopics[landIndex]);
      setLandedTopic(currentTopics[landIndex]);
      setIsSpinning(false);
      playChime();
    };

    const stepFrame = (time: number) => {
      const progress = Math.min(1, (time - startTime) / TOTAL_SPIN_MS);
      const eased = easeOutCubic(progress);
      const currentStep = Math.min(totalSteps, Math.floor(eased * totalSteps));

      if (currentStep !== lastStep) {
        const activeIdx = (startIndex + currentStep) % totalCount;
        currentTopicIndexRef.current = activeIdx;
        setCurrentTopic(currentTopics[activeIdx]);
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
  }, [isSpinning, timerState]);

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
    if (mode === "deep-research") {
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

  const currentSpeechStage = getSpeechStageIndex(timeRemaining, speechDuration, timerState === "done");
  const isOffTheCuffSpeechArc = mode === "off-the-cuff" && isSpeechOrDone;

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

  const secondaryActionLabel =
    mode === "deep-research"
      ? `Start ${formatDurationText(researchDuration)} research`
      : `Start ${formatDurationText(speechDuration)} timer`;

  return (
    <div className="page">
      {/* Ambient background glow & soft grain texture */}
      <div className="atmosphere" aria-hidden="true" />

      {/* Brand Header */}
      <header className="brand" inert={isModalOrTimerOpen ? true : undefined}>
        <p className="brand-mark">Unprompted</p>
        <h1 className="brand-line">
          made by{" "}
          <a
            className="brand-link"
            href="https://www.instagram.com/bitterbuilds/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="@bitterbuilds on Instagram"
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
            <span>@bitterbuilds</span>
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
              {MODES.find((m) => m.id === mode)?.blurb}
            </p>
            {mode === "off-the-cuff" && (
              <NicheSelect
                value={nicheId}
                onChange={handleNicheChange}
                disabled={isControlsDisabled}
              />
            )}
          </div>

          <section
            className={`reel ${isSpinning ? "is-spinning" : ""} ${
              landedTopic ? "is-landed" : ""
            }`}
          >
            <p className="reel-eyebrow">
              {isSpinning ? "Drawing…" : landedTopic ? "YOUR TOPIC" : "Ready"}
            </p>
            <p className="reel-phrase" key={tickKey}>
              {currentTopic}
            </p>
          </section>

          <p className="sr-only" aria-live="polite">
            {landedTopic ? `Your topic: ${landedTopic}` : ""}
          </p>
        </div>

        {/* Buttons & Settings action row */}
        <div className="actions">
          <div
            className="actions-main"
            inert={isModalOrTimerOpen ? true : undefined}
          >
            <button
              type="button"
              className="btn primary"
              onClick={handleSpin}
              disabled={isControlsDisabled}
            >
              {isSpinning ? "Spinning…" : landedTopic ? "Spin again" : "Spin"}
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

            {isOffTheCuffSpeechArc && (
              <ol className="speech-stages" aria-label="Speech arc">
                {SPEECH_STAGES.map((stage, idx) => (
                  <li
                    key={stage}
                    className={`speech-stage ${
                      idx < currentSpeechStage ? "is-hit" : "is-pending"
                    }`}
                  >
                    <span className="speech-stage-label">{stage}</span>
                  </li>
                ))}
              </ol>
            )}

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
              <button
                type="button"
                className="btn ghost"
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
