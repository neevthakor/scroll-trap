# Scroll Trap: Escape the Feed

**Theme:** LARPATHON — *"Turn Your Real Problem Into a Playable Game."*

![Scroll Trap title screen](docs/landing.jpg)

## My Real Problem

I pick up my phone for "five minutes," lose hours, and end up postponing studying, internship work, coding, exercise, and sleep.

## How Gameplay Shows the Problem & Teaches the Solution

Scroll Trap splits a single 8:00 AM – 12:00 AM day across **two worlds**:

1. **The Desk** — Calm dark navy, visible warm-yellow clock, clear tasks with a tiny first step, and steady hold-to-work progress.
2. **The Feed** — Tapping any notification expands it fullscreen. The clock, tasks, and resources **vanish** while your day silently accelerates to **4× speed**. Endless colorful cards with crisp popping audio pull you deeper — including unresolved *"Wait for Part 2"* cliffhangers. Escaping requires holding a quiet **"Put it down"** button for 1.5 seconds. On exit, everything goes silent and reveals: **"You said 5 minutes. It was 2h 34m."** — followed by a shifted sky and crossed-out deadlines.

### Solution Mechanics You Practice
- **Two-Minute Start (`1`)**: +15% immediate progress per task (reduces starting friction using a concrete first step like *"Reproduce it"* or *"Wear shoes"*).
- **Focus Mode (`2`)**: 10 s without notifications and 1.3× speed (25 s cooldown).
- **Controlled Break (`3`)**: +25 energy for a known 30 game-minute cost, ending by itself (20 s cooldown).
- **Phone Away (`4`)**: Clears all active notifications for 20 s of silence (once per day).
- **Late-Night Choice (10:30 PM)**: Trade unfinished work against rest (*"Put the phone away and sleep"* vs *"One more episode"*).
- **Two-Timeline Debrief**: Compare **"Your day"** against **a simulated focused player** using the same tasks, duration and random seed. This is a game comparison. It cannot predict real productivity.

## Features

- Two-world transition with 4× hidden clock distortion and silent time-loss reveal
- Seeded notification schedule escalating from morning (12 s) to afternoon (7 s) to evening (4 s), plus post-Feed rebound prompts
- Fictional notifications only (zero real social media brands)
- Pure TypeScript reducer (`src/game/reducer.ts`) and centralized tuning (`src/config/balance.ts`)
- Single `requestAnimationFrame` delta-time loop with tab-hide auto-pause
- Procedural Web Audio synthesizer (swipe pops, buzzes, calm chimes, silent reveal, last-20s faint heartbeat) with mute toggle
- Mouse, touch, and keyboard support; fits `360×640` mobile screens with no page scroll
- CSS 2.5D room, time-of-day lighting, phone transition, animated Feed and a quiet time-loss reveal
- Reduced motion in Settings and Pause. System reduced motion takes precedence.
- `?demo=1` mode for a fixed-seed 75-second recording run
- Best score saved locally via `localStorage`
- Headless bot verification script against the pure reducer

## Plan your day

Open **Classic Day** above Start to choose a scenario. Exam Eve brings the first deadline forward to noon, Internship Deadline schedules a demo for 6 PM, and Weekend Reset makes room for chores and reading. Each keeps the original work durations and focus tools. Play Again and Restart keep the chosen plan.

Optionally replace task one with a title (24 characters) and a tiny first step (32 characters). Clear both fields to revert. These are session-only labels rendered as text. Finishing a task records simulated progress only. Refreshing loses the plan and any unfinished run.

## Rewards and streaks

The title screen shows Focus Coins and a daily streak. Open the trophy for criteria and progress. Results pay once when a run reaches the summary, including a sleep ending, midnight or a demo run. Abandoning a run pays nothing. Score and the in-run combo (the original gameplay streak) are separate.

| Award | Focus Coins | Limit |
| --- | ---: | --- |
| Day completed | 30 | First three completed runs per local date |
| Task finished | 5 each | Same three runs |
| Daily challenge | 25 | Once per local date, even after the run cap |
| First Day Complete, Put the Phone Down, Focus Mode Used | 25 each | Once each per browser save |
| Three Tasks Complete | 50 | Finish at least three tasks in one run, once |
| Three-Day Streak | 100 | Once |

The challenge rotates by local calendar date between Focus Mode, Phone Away and Two-Minute Start. Use the indicated tool at least once and finish the run. Put the Phone Down requires the Phone Away tool. Rewards and prices are configured in `src/config/rewards.ts`.

The device's local date **at completion** determines the challenge and streak. Playing again that date leaves the streak unchanged. Finish on the next calendar date to add a day. Skip a date and the next finish starts a fresh streak of one. Calendar comparisons ignore daylight-saving hour differences. Changing the clock or time zone can change streaks, challenges and limits.

The shop spends earned coins only. Buying equips an item immediately. Switch owned items for free. Desk colors change the task board, the sprout decorates the board, and phone cases frame alerts and Feed cards. Room lighting and floating effects change the background. All focus tools remain free.

## Storage, offline play and prototype limits

- No accounts, server, real payments, ads, or real notifications. All audio is procedural. The comparison player is a deterministic bot.
- Versioned `localStorage` key `scroll_trap_progress_v1` holds the wallet, calendar and run counters, achievements, inventory and equipment. Invalid saves fall back to defaults. Blocked writes leave changes in memory for the session.
- **Settings → Reset progress** asks for confirmation. It keeps `scroll_trap_best_score_v1`, `scroll_trap_muted_v1` and `scroll_trap_motion_v1`. Clearing site data can erase everything. Saves are specific to this browser and origin, including the port. Use one tab since concurrent writes can overwrite each other.
- The production build caches the game after the first successful service worker installation on HTTPS or localhost. Reload offline on the same origin while the cache remains available. The dev server needs to stay online for reloads. Close old game tabs to activate a newly installed version.
- Short screens may scroll in dialogs and results. On phones swipe horizontally between stacked alerts. Swiping Feed cards is vertical.

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS 3
- Lucide React
- Web Audio API, local WebP artwork and self-hosted fonts

## Setup, Build & Verify

```bash
npm ci               # Install the locked dependencies
npm run dev          # Start local dev server (add ?demo=1 for 75s demo mode)
npm run verify:bots  # Run Focused / Beginner / Click-everything bots against the reducer
npm run verify:progress  # Calendar, rewards, save validation, purchases and scenarios
npm run build        # Type-check, build dist/ and generate the production offline cache manifest
npm run preview      # Preview production build locally
```

## Controls

| Input | Action |
|---|---|
| Hold **Work** button or `Space` | Progress the selected task |
| Click task card | Select task (switching incomplete tasks costs 2 s of refocusing) |
| `1` | Two-Minute Start (+15% to selected task, once per task) |
| `2` | Focus Mode (10 s calm, 1.3× speed, 25 s cooldown) |
| `3` | Controlled Break (+25 energy, −30 game min, 20 s cooldown) |
| `4` | Phone Away (clears all alerts, 20 s silence, once per day) |
| `X` or close button | Dismiss top notification |
| Tap notification | Enter The Feed ("Just 5 min") |
| Swipe / Wheel / `↓` `↑` / `J` `K` / **Next** | Scroll cards inside The Feed |
| Hold **Put it down** or Space (1.5 s) | Escape The Feed and trigger the time reveal |
| `Escape` | Pause / Resume (works anywhere, including The Feed) |
| `Enter` | Activates only the natively focused button |

## Deploying to Vercel

Use a static host serving `dist/` at the origin root over HTTPS. Run `npm run build` so the postbuild step creates `sw.js`. For Vercel, follow these steps.

1. Push this repository to GitHub (or use the Vercel CLI).
2. In Vercel, click **Add New → Project** and import the repository.
3. Framework Preset is auto-detected as **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy**.
5. Optional CLI deploy:
   ```bash
   npx vercel --prod
   ```

## Screenshots

[The Desk](docs/desk.jpg) · [The Feed](docs/feed.jpg) · [Time reveal](docs/reveal.jpg) · [Results](docs/results.jpg)

## Demo Video Script (75 s — run with `?demo=1`)

| Time | Shot |
|---|---|
| 0–8 s | "I only meant to check my phone for five minutes." Tap the notification. |
| 8–22 s | Swipe the Feed, then the time reveal. |
| 22–45 s | Desk: hold to work, Two-Minute Start, dismiss a wave. |
| 45–60 s | Focus Mode, Phone Away, a task completes. |
| 60–75 s | The two timelines and the takeaway. |

## Artwork and credits

The notifications, Feed cards, simulation and sound effects are original to Scroll Trap. The [room artwork](public/desk.webp) was generated for this game with the built-in image generation tool. See the [art prompt](docs/art.md). Lilita One and Nunito are distributed through Fontsource under the SIL Open Font License. See [font and Lucide notices](public/licenses.txt).

The original LARPATHON prototype used Antigravity for scaffolding, implementation, audio, checks and documentation. Codex assisted with the visual update, progression, scenarios, verification and documentation.
