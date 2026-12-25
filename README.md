# GameNight

![The shelf: six game cards, each with box art, a grade for every player count, and a short note](docs/screenshot.webp)

GameNight answers one question: given who showed up, what do we play? Every game on your shelf gets a grade from S to F
for each player count, because a game that shines with two people can be miserable with five.

- **Pick the player count** and the shelf sorts itself, best games for that number first.
- **Filter by how long it takes to teach**, from instant to very heavy, or by mood: party, cooperative, puzzle and more.
- **Roll the dice** when nobody can decide. With a player count picked, it only rolls games that are an S for it.
- **See it as a tier list**, or as cards or a table, in dark or light.
- **Have an agent add a game.** It researches how the game plays at each count and grades it against what you already
  own.

You need Python 3.11 or newer and Node 18.17 or newer. It runs on your own computer and costs nothing. The research
command is optional and uses your Claude subscription.

Mine is at https://gamenight.yaqzan.dev.

## Install

**Have an agent do it.** Give this to Claude Code, or any coding agent that can run commands on your computer:

```text
Install GameNight from https://github.com/yaqzan/gamenight on this computer. Clone it, then follow
INSTALL.md from the top. Run the check at the end of each step, and stop to ask me where it says to.
```

**Or do it yourself.**

```powershell
git clone https://github.com/yaqzan/gamenight
cd gamenight
npm --prefix frontend ci
npm --prefix frontend run build
python -m gamenight serve
```

Open http://127.0.0.1:5004 and you'll see a sample shelf of ten games. [INSTALL.md](INSTALL.md) has the rest: your own
games, box art, your phone and hosting.

## Adding games

`python -m gamenight init` copies the sample shelf to `data/games.json`, which is yours to change. Add `--empty` to
start with nothing. There are three ways to add a game:

- **Ask your agent.** Open the folder in Claude Code or another agent and say "Add Cascadia to the collection". It
  researches the game and shows you the grades before it saves them.
- **Run the research command.** It does the same without the conversation. It needs
  [Claude Code](https://claude.com/claude-code) signed in, and takes several minutes.

  ```powershell
  python -m gamenight research "Cascadia"            # shows the entry and saves nothing
  python -m gamenight research "Cascadia" --apply    # researches it, adds it and rebuilds the site
  ```

  The first one ends by printing a command that adds that same result without researching it again. A game that is
  already on the shelf is never replaced unless you add `--force`.
- **Write it yourself** in `data/games.json`. [docs/shelf.md](docs/shelf.md) describes every field.

After you edit the file by hand, check it and rebuild. The site picks it up without a restart:

```powershell
python -m gamenight validate
npm --prefix frontend run build
```

Grades are relative to your own shelf: an S at three players means one of the best things you own for three. The full
rubric is in [`.claude/docs/rating-rubric.md`](.claude/docs/rating-rubric.md).

## Your data

| where | what's in it |
|---|---|
| `data/games.json` | your shelf |
| `.research/` | research runs, and a backup from before each time a command changes your shelf |
| `frontend/public/images/` | copies of box art |
| `frontend/.env.local` | your public address, if you set one |
| `ops/cloudflared-config.yml` | your tunnel, if you have one |

All of it is gitignored, and pulling updates never touches it. The site has no login because there is nothing to change
through it. Anyone who can open it can read the whole shelf, notes included.

## How it works

`npm run build` puts your shelf inside the site itself, and a small Python server hands out the finished files on
127.0.0.1. That's why a change to `data/games.json` shows up only after a build.

```text
gamenight/            the commands: serve, init, validate, research, images, playtime
frontend/             the site (React, TypeScript, Vite)
examples/games.json   the sample shelf
docs/shelf.md         what goes in a game's entry
design/               design sketches
ops/                  tunnel example, the Windows watchdog
tests/                python -m unittest
```

I build this with coding agents. [AGENTS.md](AGENTS.md) is where they start, and the docs in `.claude/` are the
project's memory.

## License

MIT. See [LICENSE](LICENSE).
