# Installing GameNight

Written so that a coding agent can follow it from top to bottom, and a person can too. Each step ends with a check.
Don't go on until it passes.

**If you are an agent, first:**

- Work in the folder you cloned. The user's games belong in `data/games.json`, which is gitignored. Don't put their
  details in tracked files.
- `AGENTS.md` is for changing the code. Parts of it, and of `.claude/docs/ops.md`, describe the author's own computer,
  so don't run its server commands here.
- **Ask user** marks a step that needs their login, their choice or their money. Do the rest without asking.
- Never replace an entry that is already on the user's shelf without asking.
- Run every command from the repo folder. On macOS and Linux, write `python3` instead of `python`.
- If PowerShell says that running scripts is disabled, write `npm.cmd` instead of `npm`.

Steps 1 to 4 give a working shelf with the user's own games. The rest are optional, in any order.

## 1. Check what's there

| need | check | if it's missing |
|---|---|---|
| Python 3.11 or newer | `python --version` | https://www.python.org/downloads/ |
| Node 18.17, or 20.3 and newer | `node --version` | https://nodejs.org/ |
| Git | `git --version` | https://git-scm.com/downloads |

There are no Python packages to install. I run it on Windows. The app should run anywhere, but the scripts in
`ops/windows/` are for Windows only.

**Check:** all three print a version that is new enough.

## 2. Build and start

```powershell
git clone https://github.com/yaqzan/gamenight
cd gamenight
npm --prefix frontend ci
npm --prefix frontend run build
python -m gamenight validate
python -m gamenight serve
```

The last command keeps running: that is the server. Leave it open, or start it in the background. npm may warn about
install scripts or an audit. Neither stops the build.

**Check:** `validate` starts with `OK` and says `10 games`. `Invoke-RestMethod http://127.0.0.1:5004/api/health` answers
`ok: True` and `games: 10`. http://127.0.0.1:5004 shows ten game cards.

Port 5004 taken? Add `--port <n>` to `serve`, and use that number in every address below.

## 3. Start your own shelf

**Ask user** whether to start from the ten sample games or from nothing, then run one of these:

```powershell
python -m gamenight init            # a copy of the sample shelf
python -m gamenight init --empty    # an empty shelf
```

It never touches a shelf that is already there.

**Check:** it prints the path of the new `games.json`, inside `data`.

## 4. Put the games in

**Ask user** which games they own, and which editions and expansions. A photo of the shelf works if you can read it. Ask
them to name a few favorites, and at which player counts.

Write an entry for each game in `data/games.json`, in alphabetical order. [docs/shelf.md](docs/shelf.md) has the fields,
and [`.claude/docs/rating-rubric.md`](.claude/docs/rating-rubric.md) says how to grade. Grades compare the games on this
shelf with each other, so look over the whole list again at the end. Show the user the grades before you save them.

```powershell
python -m gamenight validate
npm --prefix frontend run build
```

**Check:** `validate` starts with `OK`, names the file in `data`, and has the right number of games. Reload the page: it
shows them. The server doesn't need a restart.

`python -m gamenight research "<name>"` can do one game at a time, through the `claude` command. **Ask user** before you
use it for a long list, because every game is a separate research run on their Claude subscription.

## 5. Optional: box art and playing times

These come from BoardGameGeek, which wants a token. The sample games already have both.

1. **Ask user** to register a free non-commercial application at https://boardgamegeek.com/applications. Approval can
   take a week.
2. **Ask user** to save the token themselves, in a PowerShell window of their own, and then open a new window for the
   next step:

   ```powershell
   [Environment]::SetEnvironmentVariable('BGG_API_TOKEN', '<their token>', 'User')
   ```
3. Look first, then save and rebuild:

   ```powershell
   python -m gamenight images
   python -m gamenight images --apply
   python -m gamenight playtime --apply
   npm --prefix frontend run build
   ```

**Check:** `python -m gamenight images` says `0 / <n> games need a BGG image lookup`, or counts only the games it
couldn't find. Look at the page: a game that shares its name with another can get the wrong box.

## 6. Optional: open it on a phone

The server only answers on this computer. [Tailscale](https://tailscale.com) connects the user's own devices privately.
With it running on this computer and the phone:

```powershell
tailscale serve --bg --https=8444 http://127.0.0.1:5004
```

**Check:** `https://<machine>.<tailnet>.ts.net:8444` opens on the phone. `tailscale status` shows the name.

## 7. Optional: publish it

It needs a domain on Cloudflare and `cloudflared`. **Ask user** first: anyone on the internet can then read the shelf
and its notes. Nobody can change anything through the site.

1. **Ask user** to run `cloudflared tunnel login`, which opens their browser. Then
   `cloudflared tunnel create gamenight`.
2. Copy `ops/cloudflared-config.example.yml` to `ops/cloudflared-config.yml`. Fill in the tunnel id, the path to its
   credentials file, and the name they want, such as `games.example.com`.
3. Put the same address in `frontend/.env.local`, and rebuild. It goes in the footer and in link previews:

   ```powershell
   Set-Content frontend\.env.local 'VITE_SITE_URL=https://games.example.com'
   npm --prefix frontend run build
   ```
4. `cloudflared tunnel --config ops/cloudflared-config.yml route dns <tunnel-id> games.example.com`, then
   `cloudflared tunnel --config ops/cloudflared-config.yml run gamenight`, which keeps running.

**Check:** `https://games.example.com/api/health` answers with `"ok": true` and the number of games.

## 8. Optional: keep it running on Windows

A scheduled task that looks every five minutes and starts the server, and the tunnel from step 7 if there is one, when
they are down. First stop the server and try the script by hand. It waits about 20 seconds:

```powershell
powershell -ExecutionPolicy Bypass -File ops\windows\watchdog.ps1
Get-Content ops\windows\logs\watchdog.log -Tail 1
```

**Check:** the last line says `app=True`.

Then register it. **Ask user** first, since it changes their computer outside this folder:

```powershell
powershell -ExecutionPolicy Bypass -File ops\windows\install-tasks.ps1
```

**Check:** it prints `Registered task: GameNight Watchdog`. Run from a window opened as administrator, it also starts at
logon. Otherwise it starts within five minutes of it. If you use another port, add `-Port <n>` to both scripts.

## Updating

```powershell
git pull
npm --prefix frontend ci
npm --prefix frontend run build
```

Then restart the server.

## Removing it

1. If you did step 8: `Unregister-ScheduledTask -TaskName 'GameNight Watchdog' -Confirm:$false`
2. Stop the server, and `cloudflared` if it is running for GameNight.
3. If you did step 6: `tailscale serve --https=8444 off`
4. If you did step 7: `cloudflared tunnel delete gamenight`, and remove the name from the domain's DNS in Cloudflare.
5. If you did step 5, the token is still saved: `[Environment]::SetEnvironmentVariable('BGG_API_TOKEN', $null, 'User')`
6. Delete the folder. **Ask user** first: `data/games.json` inside it is their shelf, and there is no other copy.
