export interface Section {
  id: string;
  label: string;
  emoji: string;
  topics: string[];
}

export const ALL_ID = "all";
export const DEEP_RESEARCH_ID = "deep-research";

// Deep Research stays last so it is the final option in the section dropdown.
export const DEFAULT_SECTIONS: Section[] = [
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
];

const STORAGE_KEY = "unprompted:sections";

function isSection(value: unknown): value is Section {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.id === "string" &&
    typeof s.label === "string" &&
    typeof s.emoji === "string" &&
    Array.isArray(s.topics) &&
    s.topics.every((t) => typeof t === "string")
  );
}

/** The user's customized sections, or null when they are still on the defaults. */
export function loadSections(): Section[] | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return Array.isArray(parsed) && parsed.every(isSection) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSections(sections: Section[]) {
  try {
    if (sections === DEFAULT_SECTIONS) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(sections));
  } catch {
    // Local storage may not be accessible
  }
}

/** Topics to spin through: one section's, or every section's (without repeats) for "all". */
export function getTopics(sections: Section[], sectionId: string): string[] {
  if (sectionId === ALL_ID) return [...new Set(sections.flatMap((s) => s.topics))];
  return sections.find((s) => s.id === sectionId)?.topics ?? [];
}

export const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// Also match by name, in case the user removed a default section and made their own.
const findMatch = (sections: Section[], def: Section) =>
  sections.find((s) => s.id === def.id) ??
  sections.find((s) => sameText(s.label, def.label));

export interface MissingDefaults {
  section: Section;
  /** True when the whole section is gone, not just some of its topics. */
  isSectionMissing: boolean;
  topics: string[];
}

/** Default sections and topics the user no longer has. */
export function getMissingDefaults(sections: Section[]): MissingDefaults[] {
  return DEFAULT_SECTIONS.map((def) => {
    const current = findMatch(sections, def);
    return {
      section: def,
      isSectionMissing: !current,
      topics: def.topics.filter((t) => !current?.topics.some((c) => sameText(c, t))),
    };
  }).filter((m) => m.isSectionMissing || m.topics.length > 0);
}

/** Put default topics back in their original place, recreating the section if needed. */
export function restoreDefaults(
  sections: Section[],
  def: Section,
  topics: string[]
): Section[] {
  const current = findMatch(sections, def);
  if (current) {
    const merged = [
      ...def.topics.filter((t) => current.topics.includes(t) || topics.includes(t)),
      ...current.topics.filter((t) => !def.topics.includes(t)),
    ];
    return sections.map((s) => (s === current ? { ...s, topics: merged } : s));
  }
  const order = (s: Section) => DEFAULT_SECTIONS.findIndex((d) => d.id === s.id);
  const nextIdx = sections.findIndex((s) => order(s) > order(def));
  const at = nextIdx === -1 ? sections.length : nextIdx;
  return [
    ...sections.slice(0, at),
    { ...def, topics: def.topics.filter((t) => topics.includes(t)) },
    ...sections.slice(at),
  ];
}

const COMPLETED_KEY = "unprompted:completed";

/** Topics the user has marked as complete. A topic in two sections counts in both. */
export function loadCompleted(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(COMPLETED_KEY) ?? "[]");
    return new Set(
      Array.isArray(parsed) ? parsed.filter((t) => typeof t === "string") : []
    );
  } catch {
    return new Set();
  }
}

export function saveCompleted(completed: Set<string>) {
  try {
    localStorage.setItem(COMPLETED_KEY, JSON.stringify([...completed]));
  } catch {
    // Local storage may not be accessible
  }
}

const SKIP_COMPLETED_KEY = "unprompted:skip-completed";

/** Whether spins leave out completed topics. On unless the user turned it off. */
export function loadSkipCompleted(): boolean {
  try {
    return localStorage.getItem(SKIP_COMPLETED_KEY) !== "false";
  } catch {
    return true;
  }
}

export function saveSkipCompleted(skip: boolean) {
  try {
    localStorage.setItem(SKIP_COMPLETED_KEY, String(skip));
  } catch {
    // Local storage may not be accessible
  }
}

/** The topics a spin can land on. */
export function getSpinTopics(
  topics: string[],
  completed: Set<string>,
  skipCompleted: boolean
): string[] {
  return skipCompleted ? topics.filter((t) => !completed.has(t)) : topics;
}
