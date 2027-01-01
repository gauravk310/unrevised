import React, { useId, useRef, useState } from "react";
import {
  DEEP_RESEARCH_ID,
  getMissingDefaults,
  restoreDefaults,
  sameText,
  type Section,
} from "./sections";

function AddForm({
  label,
  buttonText,
  existing,
  onAdd,
}: {
  label: string;
  buttonText: string;
  existing: string[];
  onAdd: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const errorId = useId();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    if (existing.some((item) => sameText(item, value))) {
      setError(`“${value}” is already there.`);
      return;
    }
    onAdd(value);
    setText("");
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="manage-add">
        <input
          className="manage-input"
          type="text"
          maxLength={80}
          autoComplete="off"
          placeholder={buttonText}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
        />
        <button type="submit" className="btn secondary" disabled={!text.trim()}>
          Add
        </button>
      </div>
      {error && (
        <p className="manage-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

// Needs a second click, since these actions can't be undone.
function ConfirmButton({
  text,
  confirmText,
  ariaLabel,
  onConfirm,
}: {
  text: string;
  confirmText: string;
  ariaLabel: string;
  onConfirm: () => void;
}) {
  const [isArmed, setIsArmed] = useState(false);
  return (
    <button
      type="button"
      className="btn ghost"
      aria-label={isArmed ? `${ariaLabel}: ${confirmText}` : ariaLabel}
      onBlur={() => setIsArmed(false)}
      onClick={() => {
        setIsArmed(!isArmed);
        if (isArmed) onConfirm();
      }}
    >
      {isArmed ? confirmText : text}
    </button>
  );
}

// Popup listing the default sections and topics the user is missing, to add back.
function LoadDefaults({
  sections,
  onChange,
}: {
  sections: Section[];
  onChange: (next: Section[]) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const missing = getMissingDefaults(sections);
  const missingCount = missing.reduce((sum, m) => sum + m.topics.length, 0);

  // The clicked button disappears, so hand keyboard focus to Done
  const apply = (next: Section[]) => {
    doneRef.current?.focus();
    onChange(next);
  };

  // Also closes the popup once the last missing topic is added back
  if (missing.length === 0) return null;

  return (
    <div>
      <button
        type="button"
        className="btn secondary manage-load"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        Load defaults ({missingCount} missing)
      </button>

      <dialog
        ref={dialogRef}
        className="defaults-dialog"
        aria-labelledby={titleId}
        onClick={(e) => {
          // The panel fills the dialog, so a click on the dialog itself is the backdrop
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="defaults-panel">
          <header>
            <h2 className="settings-panel-title" id={titleId}>
              Load defaults
            </h2>
            <p className="settings-panel-blurb">
              Tap a topic to add it back. Your own topics stay as they are.
            </p>
          </header>

          <div className="defaults-list">
            {missing.map(({ section, isSectionMissing, topics }) => (
              <section
                key={section.id}
                className="manage-missing-group"
                aria-label={`Missing from ${section.label}`}
              >
                <header className="manage-head">
                  <span className="niche-emoji" aria-hidden="true">
                    {section.emoji}
                  </span>
                  <h2 className="manage-title">{section.label}</h2>
                  <span className="manage-count">
                    {isSectionMissing
                      ? "Section removed"
                      : `${topics.length} missing`}
                  </span>
                  <button
                    type="button"
                    className="btn ghost"
                    aria-label={
                      isSectionMissing
                        ? `Add section ${section.label}`
                        : `Add all missing topics to ${section.label}`
                    }
                    onClick={() =>
                      apply(restoreDefaults(sections, section, topics))
                    }
                  >
                    {isSectionMissing ? "Add section" : "Add these"}
                  </button>
                </header>
                <ul className="manage-topics">
                  {topics.map((topic) => (
                    <li key={topic}>
                      <button
                        type="button"
                        className="manage-restore"
                        aria-label={`Add ${topic}`}
                        onClick={() =>
                          apply(restoreDefaults(sections, section, [topic]))
                        }
                      >
                        + {topic}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <footer className="defaults-foot">
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                apply(
                  missing.reduce(
                    (acc, m) => restoreDefaults(acc, m.section, m.topics),
                    sections
                  )
                )
              }
            >
              Add all
            </button>
            <button
              type="button"
              className="btn secondary"
              ref={doneRef}
              onClick={() => dialogRef.current?.close()}
            >
              Done
            </button>
          </footer>
        </div>
      </dialog>
    </div>
  );
}

export default function ManageSections({
  sections,
  onChange,
  completed,
  onCompletedChange,
  skipCompleted,
  onSkipCompletedChange,
}: {
  sections: Section[];
  onChange: (next: Section[]) => void;
  completed: Set<string>;
  onCompletedChange: (topic: string, isCompleted: boolean) => void;
  skipCompleted: boolean;
  onSkipCompletedChange: (skip: boolean) => void;
}) {
  const countDone = (section: Section) =>
    section.topics.filter((t) => completed.has(t)).length;

  const setTopics = (id: string, topics: string[]) =>
    onChange(sections.map((s) => (s.id === id ? { ...s, topics } : s)));

  const addSection = (label: string) => {
    const section: Section = {
      id: `custom-${Date.now()}`,
      label,
      emoji: "📌",
      topics: [],
    };
    // Deep Research stays the last option
    onChange([
      ...sections.filter((s) => s.id !== DEEP_RESEARCH_ID),
      section,
      ...sections.filter((s) => s.id === DEEP_RESEARCH_ID),
    ]);
  };

  const removeTopic = (
    section: Section,
    topic: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    // Keep keyboard focus in the list once this topic is gone
    const item = e.currentTarget.closest("li");
    const neighbour = item?.nextElementSibling ?? item?.previousElementSibling;
    neighbour?.querySelector<HTMLElement>(".manage-remove")?.focus();
    setTopics(
      section.id,
      section.topics.filter((t) => t !== topic)
    );
  };

  return (
    <div className="manage">
      <AddForm
        label="New section name"
        buttonText="Add a section"
        existing={["All", ...sections.map((s) => s.label)]}
        onAdd={addSection}
      />

      <label className="manage-switch">
        <span>
          Skip completed topics
          <small>
            {skipCompleted
              ? "Spins leave out topics you've completed."
              : "Spins can land on completed topics too."}
          </small>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={skipCompleted}
          onChange={(e) => onSkipCompletedChange(e.target.checked)}
        />
      </label>

      <LoadDefaults sections={sections} onChange={onChange} />

      <div className="manage-grid">
      {sections.map((section) => (
        <section
          key={section.id}
          className="manage-section"
          aria-label={section.label}
        >
          <header className="manage-head">
            <span className="niche-emoji" aria-hidden="true">
              {section.emoji}
            </span>
            <h2 className="manage-title">{section.label}</h2>
            <span
              className="manage-count"
              aria-label={`${countDone(section)} of ${section.topics.length} topics completed`}
            >
              {countDone(section)}/{section.topics.length}
            </span>
            <ConfirmButton
              text="Remove"
              confirmText="Confirm remove"
              ariaLabel={`Remove section ${section.label}`}
              onConfirm={() =>
                onChange(sections.filter((s) => s.id !== section.id))
              }
            />
          </header>

          {section.topics.length > 0 ? (
            <ul className="manage-topics">
              {section.topics.map((topic) => (
                <li
                  key={topic}
                  className={`manage-topic ${completed.has(topic) ? "is-done" : ""}`}
                >
                  <button
                    type="button"
                    className="manage-toggle"
                    aria-pressed={completed.has(topic)}
                    aria-label={`${topic}, completed`}
                    title={
                      completed.has(topic)
                        ? "Mark as not complete"
                        : "Mark as complete"
                    }
                    onClick={() => onCompletedChange(topic, !completed.has(topic))}
                  >
                    <span className="manage-check" aria-hidden="true">
                      {completed.has(topic) ? "✓" : ""}
                    </span>
                    {topic}
                  </button>
                  <button
                    type="button"
                    className="manage-remove"
                    aria-label={`Remove ${topic}`}
                    onClick={(e) => removeTopic(section, topic, e)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="manage-empty">No topics yet. Add the first one.</p>
          )}

          <AddForm
            label={`New topic in ${section.label}`}
            buttonText="Add a topic"
            existing={section.topics}
            onAdd={(topic) => setTopics(section.id, [...section.topics, topic])}
          />
        </section>
      ))}
      </div>

      <div className="manage-foot">
        <p className="manage-note">Saved in this browser.</p>
      </div>
    </div>
  );
}
