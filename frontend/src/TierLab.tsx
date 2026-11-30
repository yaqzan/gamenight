import { useEffect, useMemo, useState } from "react";
import type { Game, Source, Tier } from "./types";
import { tierRank } from "./constants";
import { SOURCE_LABEL } from "./sources";

// Experimental view at /#tierlab: the shelf as a classic tier list per player count, with S/A
// tightened by caps (% of the games at THAT count, party games curved in their own pool).
// Nothing here writes data: proposed tiers are computed in the browser from games.json.
// The ChatGPT source is shown as it ranked it: no caps or bell, those curve the hand-set tiers.

const SHOWN: Tier[] = ["S", "A", "B", "C", "D"];
type Signal = Record<string, Record<string, number>>;

interface Placed {
  game: Game;
  hand: Tier;
  proposed: Tier;
}

/** Cap S and A at a share of this pool's games. Rank = hand tier, then the BGG per-count signal.
 *  Only hand-S can be S and only hand-S/A can be A; overflow drops one band at a time. */
function propose(pool: Game[], count: number, sCap: number, aCap: number, signal: Signal): Placed[] {
  const key = String(count);
  const sig = (g: Game) => signal[g.name]?.[key] ?? 0.5;
  const ranked = [...pool].sort(
    (a, b) => tierRank(a.pc[key]) - tierRank(b.pc[key]) || sig(b) - sig(a) || a.name.localeCompare(b.name),
  );
  let sLeft = Math.round(sCap * pool.length);
  let aLeft = Math.round(aCap * pool.length);
  return ranked.map((g) => {
    const hand = g.pc[key];
    let proposed = hand;
    if (hand === "S" && sLeft > 0) {
      sLeft--;
    } else if (hand === "S" || hand === "A") {
      if (aLeft > 0) {
        aLeft--;
        proposed = "A";
      } else proposed = "B";
    }
    return { game: g, hand, proposed };
  });
}

/** Bell: force every tier to a fixed share of the pool, ranked by hand tier then signal. */
const BELL: [Tier, number][] = [["S", 0.1], ["A", 0.2], ["B", 0.4], ["C", 0.2], ["D", 0.1]];
function bell(pool: Game[], count: number, signal: Signal): Placed[] {
  const key = String(count);
  const sig = (g: Game) => signal[g.name]?.[key] ?? 0.5;
  const ranked = [...pool].sort(
    (a, b) => tierRank(a.pc[key]) - tierRank(b.pc[key]) || sig(b) - sig(a) || a.name.localeCompare(b.name),
  );
  const n = ranked.length;
  const quota = BELL.map(([, share]) => Math.round(share * n));
  quota[2] += n - quota.reduce((x, y) => x + y, 0);
  const out: Placed[] = [];
  let i = 0;
  BELL.forEach(([t], k) => {
    for (const g of ranked.slice(i, i + quota[k])) out.push({ game: g, hand: g.pc[key], proposed: t });
    i += quota[k];
  });
  return out;
}

/** ChatGPT's own list: its tiers, in its rank order. */
function asRanked(pool: Game[], count: number): Placed[] {
  const key = String(count);
  return [...pool]
    .sort((a, b) => a.rank![key] - b.rank![key])
    .map((g) => ({ game: g, hand: g.pc[key], proposed: g.pc[key] }));
}

type Mode = "current" | "cap" | "bell";
const MODE_NOTE: Record<Mode, string> = {
  current: "your hand-set tiers",
  cap: "S/A capped",
  bell: "forced bell: S10 A20 B40 C20 D10",
};

const delta = (p: Placed) => Math.abs(tierRank(p.hand) - tierRank(p.proposed));

function Tile({ p, mode, count }: { p: Placed; mode: Mode; count: number }) {
  const g = p.game;
  // Set only on the ChatGPT view.
  const row = g.rank ? g.gpt?.counts[String(count)] : undefined;
  const src = g.imageLocal ? `/${g.imageLocal}` : g.image;
  const moved = mode !== "current" && p.hand !== p.proposed;
  const big = moved && delta(p) >= 2;
  return (
    <div
      className={`tl-tile${moved ? " is-moved" : ""}${big ? " is-big" : ""}`}
      title={`${row ? `#${row.rank} ` : ""}${g.name} (${p.hand}${moved ? ` → ${p.proposed}` : ""})${row?.setup ? `: ${row.setup}` : ""}`}
    >
      {src ? <img src={src} alt={g.name} loading="lazy" /> : <span>{g.name}</span>}
      {row?.check && <span className="tl-delta">*</span>}
      {moved && (
        <span className="tl-delta">
          {p.hand}→{p.proposed}
        </span>
      )}
    </div>
  );
}

function Pool({ title, placed, mode, count }: { title: string; placed: Placed[]; mode: Mode; count: number }) {
  const tierOf = (p: Placed) => (mode === "current" ? p.hand : p.proposed);
  const asIs = placed[0]?.game.rank ? "ChatGPT's tiers" : MODE_NOTE.current;
  const moved = placed.filter((p) => p.hand !== p.proposed);
  const big = moved.filter((p) => delta(p) >= 2);
  const toB = placed.filter((p) => (p.hand === "S" || p.hand === "A") && p.proposed === "B").length;
  return (
    <section className="tl-pool">
      <div className="tl-pool-head">{title}</div>
      <div className="tl-pool-sub">
        {placed.length} games ·{" "}
        {mode === "current" ? asIs : `${MODE_NOTE[mode]} · ${moved.length} move, ${big.length} by 2+ tiers · ${toB} S/A games fall to B`}
      </div>
      {SHOWN.map((t) => {
        const row = placed.filter((p) => tierOf(p) === t);
        return (
          <div className="tl-row" key={t}>
            <div className="tl-label" style={{ background: `var(--q-${t})` }}>
              {t}
              <small>{row.length}</small>
            </div>
            <div className="tl-tiles">
              {row.map((p) => (
                <Tile key={p.game.name} p={p} mode={mode} count={count} />
              ))}
            </div>
          </div>
        );
      })}
      {mode !== "current" && moved.length > 0 && (
        <div className="tl-moves">{moved.map((p) => `${p.game.name} ${p.hand}→${p.proposed}`).join(" · ")}</div>
      )}
    </section>
  );
}

// Remembered across toggling to the shelf and back (module scope outlives the component).
const saved = { mode: "cap" as Mode, sCap: 0.15, aCap: 0.45 };

export default function TierLab({ games, source, count }: { games: Game[]; source: Source; count: number }) {
  const gpt = source === "gpt";
  const [chosenMode, setMode] = useState<Mode>(saved.mode);
  const mode: Mode = gpt ? "current" : chosenMode;
  const [sCap, setSCap] = useState(saved.sCap);
  const [aCap, setACap] = useState(saved.aCap);
  saved.mode = chosenMode;
  saved.sCap = sCap;
  saved.aCap = aCap;
  const [signal, setSignal] = useState<Signal>({});

  useEffect(() => {
    fetch("/tierlab-signal.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then(setSignal)
      .catch(() => undefined);
  }, []);

  const { main: mainPool, party: partyPool } = useMemo(() => {
    const at = games.filter((g) => g.pc[String(count)]);
    const isParty = (g: Game) => g.vibes.includes("Party");
    return {
      main: at.filter((g) => !isParty(g)),
      party: at.filter(isParty),
    };
  }, [games, count]);
  const place = (pool: Game[]) =>
    gpt ? asRanked(pool, count) : mode === "bell" ? bell(pool, count, signal) : propose(pool, count, sCap, aCap, signal);
  const labels = SHOWN.map((t) => `${t} ${SOURCE_LABEL[source][t]}`).join(" · ");

  return (
    <>
      {!gpt && (
        <div className="tl-ctl">
          <div className="seg" role="group" aria-label="Mode">
            {(["current", "cap", "bell"] as const).map((m) => (
              <button key={m} className={`mono${mode === m ? " is-on" : ""}`} onClick={() => setMode(m)}>
                {m}
              </button>
            ))}
          </div>
          <label>
            S cap {Math.round(sCap * 100)}%
            <input type="range" min={5} max={40} value={Math.round(sCap * 100)} onChange={(e) => setSCap(+e.target.value / 100)} />
          </label>
          <label>
            A cap {Math.round(aCap * 100)}%
            <input type="range" min={5} max={50} value={Math.round(aCap * 100)} onChange={(e) => setACap(+e.target.value / 100)} />
          </label>
        </div>
      )}
      <p className="tl-pool-sub">
        {gpt
          ? `ChatGPT's ranking at ${count}p, in its order inside each tier. It graded party games on the same scale as the rest. ${labels}. * = needs a particular edition or part.`
          : `Caps are shares of the games at ${count}p in each pool. Order inside a tier: your hand tier, then BGG poll fit and rating. ${labels}. Outlined tiles moved; red tag = 2+ tiers.`}
      </p>
      {mainPool.length > 0 && (
        <Pool title={`Main shelf at ${count}p`} placed={place(mainPool)} mode={mode} count={count} />
      )}
      {partyPool.length > 0 && (
        <Pool title={`Party bracket at ${count}p`} placed={place(partyPool)} mode={mode} count={count} />
      )}
    </>
  );
}
