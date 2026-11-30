import type { Source } from "../types";

/** Header toggle: whose tiers the shelf and tier list show. */
export default function SourceToggle({ source, onChange }: { source: Source; onChange: (s: Source) => void }) {
  return (
    <div className="seg" role="group" aria-label="Ranked by">
      {(
        [
          ["claude", "Claude"],
          ["gpt", "GPT"],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          className={`mono${source === value ? " is-on" : ""}`}
          aria-pressed={source === value}
          title={value === "claude" ? "Claude's rankings" : "ChatGPT's rankings"}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
