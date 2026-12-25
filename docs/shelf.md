# The shelf file

Your shelf is `data/games.json`, a list with one entry for each game. A small one looks like this:

```json
[
  {
    "name": "Patchwork",
    "learn": "A",
    "pc": { "2": "S" },
    "vibes": ["Duel", "Puzzle"],
    "sweet": "2p",
    "note": "One or two sentences on how it actually plays."
  }
]
```

Save it as UTF-8 without a byte order mark. `python -m gamenight validate` checks every entry and says what's wrong.

## Fields every game needs

| field | what goes in it |
|---|---|
| `name` | The game's name. Two entries can't share one. |
| `pc` | A grade for each player count: `S`, `A`, `B`, `C`, `D` or `F`. List only counts the game supports, from 1 to 20. The page has buttons for 1 to 10 and 12. |
| `learn` | How long it takes to teach new players: `S` instant, `A` about 10 minutes, `B` about 30, `C` needs an experienced table, `D` heavy rulebook, `F` very heavy. |
| `vibes` | One to five words from the list below. |
| `sweet` | The best player counts, in your own words: `2p`, `3-4p`, `Any count`. |
| `note` | How it plays, in 400 characters or fewer. |

The vibes are Strategy, Duel, Abstract, Cooperative, Solo, Party, Social, Social Deduction, Filler, Worker Placement,
Deckbuilder, Engine Builder, Auction, Racing, Legacy, Puzzle and Chill. To add one, change it in both
[`gamenight/schema.py`](../gamenight/schema.py) and [`frontend/src/constants.ts`](../frontend/src/constants.ts).

## Optional fields

| field | what goes in it |
|---|---|
| `learnExp` | The teaching grade with your expansions in play, shown when the dice pick the game. |
| `bggId` | The game's number on [BoardGameGeek](https://boardgamegeek.com), as text: `"163412"`. The card then links to its page. |
| `image` | The address of a picture of the box. `images` fills it in. |
| `imageLocal` | A copy of that picture under `frontend/public/images/`. `images` fills it in. |
| `time` | Minutes for each player count: `{ "2": 30 }`. `playtime` fills it in. |
| `gpt` | A second ranking of the same game, from ChatGPT. See below. |

## Box art and playing times

```powershell
python -m gamenight images      # what box art it would add
python -m gamenight playtime    # what playing times it would add
```

Add `--apply` to save the result, and `--only "Name"` to do one game. Both need a BoardGameGeek token in the
`BGG_API_TOKEN` environment variable: [INSTALL.md](../INSTALL.md#5-optional-box-art-and-playing-times) says how to get
one.

- `images` looks a game up by name, so check the picture when several games or editions share one.
- BoardGameGeek gives one range of minutes for a game. `playtime` spreads that range evenly from the lowest player count
  to the highest, which is wrong for games that always take the same time.

## A second ranking

`gpt` holds ChatGPT's own grade and position for the game at each player count:

```json
"gpt": {
  "counts": {
    "2": { "tier": "S", "rank": 1, "why": "A sentence on why it ranks here." }
  }
}
```

`tier`, `rank` and `why` are required. `setup` can say what that count needs, such as an expansion. Once any game has a
`gpt` block, the page gets a switch between the two rankings and opens on ChatGPT's. Games without a block are left out
of that view.

## Doing something after every change

Set the `GAMENIGHT_AFTER_WRITE` environment variable to a command, and it runs each time a GameNight command changes
your shelf. I use it to copy the shelf into my notes. After you edit the file by hand, `python -m gamenight hooks` runs
it.
