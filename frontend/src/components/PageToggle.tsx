/** Header toggle between the shelf (original) and the experimental tier-list view (#tierlab). */
// Drawn on a 15px grid at 15px, so every edge lands on a whole pixel.
function ShelfIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="currentColor" aria-hidden="true">
      <path d="M1 1h3v5H1zM5 3h4v3H5zM10 1h4v5h-4zM0 6h15v1H0z" />
      <path d="M1 9h5v4H1zM7 8h3v5H7zM11 10h3v3h-3zM0 13h15v1H0z" />
    </svg>
  );
}

function TierIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="2" y="3" width="5" height="5" rx="1" />
      <rect x="9" y="3" width="3.5" height="5" rx="1" opacity="0.55" />
      <rect x="14" y="3" width="3.5" height="5" rx="1" opacity="0.55" />
      <rect x="2" y="10" width="5" height="5" rx="1" />
      <rect x="9" y="10" width="3.5" height="5" rx="1" opacity="0.55" />
      <rect x="2" y="17" width="5" height="5" rx="1" />
      <rect x="9" y="17" width="3.5" height="5" rx="1" opacity="0.55" />
      <rect x="14" y="17" width="3.5" height="5" rx="1" opacity="0.55" />
      <rect x="19" y="17" width="3" height="5" rx="1" opacity="0.55" />
    </svg>
  );
}

export type Page = "shelf" | "tiers";

export default function PageToggle({ page, onChange }: { page: Page; onChange: (p: Page) => void }) {
  return (
    <div className="seg seg-icon" role="group" aria-label="Page">
      <button
        className={page === "shelf" ? "is-on" : ""}
        aria-pressed={page === "shelf"}
        aria-label="Shelf"
        title="Shelf (original)"
        onClick={() => onChange("shelf")}
      >
        <ShelfIcon />
      </button>
      <button
        className={page === "tiers" ? "is-on" : ""}
        aria-pressed={page === "tiers"}
        aria-label="Tier list"
        title="Tier list view"
        onClick={() => onChange("tiers")}
      >
        <TierIcon />
      </button>
    </div>
  );
}
