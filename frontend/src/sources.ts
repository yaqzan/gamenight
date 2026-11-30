import type { Game, GptCount, Source, Tier } from "./types";
import { QUALITY_LABEL, tierRank } from "./constants";

/** Band wording per ranking source; ChatGPT's is its spreadsheet's own tier guide. */
export const SOURCE_LABEL: Record<Source, Record<Tier, string>> = {
  claude: QUALITY_LABEL,
  gpt: { S: "Standout", A: "Strong choice", B: "Good option", C: "Situational", D: "Weak fit", F: "Avoid" },
};

/** ChatGPT's blurb for the selected count, or for the game's best count when none is selected. */
function gptNote(game: Game, count: number | null): string {
  const counts = game.gpt!.counts;
  const best = Object.keys(counts).sort(
    (a, b) => tierRank(counts[a].tier) - tierRank(counts[b].tier) || counts[a].rank - counts[b].rank,
  )[0];
  const picked = count !== null && counts[String(count)] ? String(count) : null;
  const row: GptCount = counts[picked ?? best];
  const parts = [picked ? row.why : `At ${best}p: ${row.why}`];
  if (row.setup) parts.push(row.setup);
  return parts.join(" ");
}

/** The shelf as one source ranks it: `pc`, `rank` and `note` swapped, everything else shared.
 *  Games ChatGPT never ranked are left out of its view. */
export function shelfFor(games: Game[], source: Source, count: number | null): Game[] {
  if (source === "claude") return games;
  return games
    .filter((g) => g.gpt)
    .map((g) => {
      const rows = Object.entries(g.gpt!.counts);
      return {
        ...g,
        pc: Object.fromEntries(rows.map(([c, r]) => [c, r.tier])),
        rank: Object.fromEntries(rows.map(([c, r]) => [c, r.rank])),
        note: gptNote(g, count),
      };
    });
}
