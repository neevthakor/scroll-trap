# Scroll Trap: Escape the Feed

**Theme:** LARPATHON — *"Turn Your Real Problem Into a Playable Game."*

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
- **Two-Timeline Debrief**: Compare **"Your day"** against **"Same day, phone away"** generated deterministically with the exact same notification seed.

## Features

- Two-world transition with 4× hidden clock distortion and silent time-loss reveal
- Seeded notification schedule escalating from morning (12 s) to afternoon (7 s) to evening (4 s), plus post-Feed rebound prompts
- Fictional notifications only (zero real social media brands)
- Pure TypeScript reducer (`src/game/reducer.ts`) and centralized tuning (`src/config/balance.ts`)
- Single `requestAnimationFrame` delta-time loop with tab-hide auto-pause
- Procedural Web Audio synthesizer (swipe pops, buzzes, calm chimes, silent reveal, last-20s faint heartbeat) with mute toggle
- Mouse, touch, and keyboard support; fits `360×640` mobile screens with no page scroll
- Reduced-motion support (`prefers-reduced-motion`)
- `?demo=1` mode for a fixed-seed 75-second recording run
- Best score saved locally via `localStorage`
- Headless bot verification script against the pure reducer

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS 3
- Lucide React
- Web Audio API (no external audio or image assets)

## Setup, Build & Verify

```bash
npm install
npm run dev          # Start local dev server (add ?demo=1 for 75s demo mode)
npm run verify:bots  # Run Focused / Beginner / Click-everything bots against the reducer
npm run build        # Type-check and build production bundle into dist/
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
| Hold **Put it down** (1.5 s) | Escape The Feed and trigger the time reveal |
| `Escape` | Pause / Resume (works anywhere, including The Feed) |
| `Enter` | Activates only the natively focused button |

## Deploying to Vercel

1. Push this repository to GitHub (or use the Vercel CLI).
2. In Vercel, click **Add New → Project** and import the repository.
3. Framework Preset is auto-detected as **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy**.
5. Optional CLI deploy:
   ```bash
   npx vercel --prod
   ```

## Links & Screenshots

- **Live Demo:** `[ADD LIVE VERCEL URL]`
- **Devpost Submission:** `[ADD DEVPOST URL]`
- **Screenshots:**
  - Landing: `[docs/landing.png]`
  - The Desk: `[docs/desk.png]`
  - The Feed: `[docs/feed.png]`
  - Time Reveal: `[docs/reveal.png]`
  - Results Timelines: `[docs/results.png]`

## Demo Video Script (75 s — run with `?demo=1`)

| Time | Shot |
|---|---|
| 0–8 s | "I only meant to check my phone for five minutes." Tap the notification. |
| 8–22 s | Swipe the Feed, then the time reveal. |
| 22–45 s | Desk: hold to work, Two-Minute Start, dismiss a wave. |
| 45–60 s | Focus Mode, Phone Away, a task completes. |
| 60–75 s | The two timelines and the takeaway. |

## Originality Statement

All UI, copy, fictional notification messages, Feed cards, game rules, timeline simulation, and procedural Web Audio effects were built originally for LARPATHON. No external brand logos, copyrighted media, APIs, or external assets are used.

## Honest AI Tool Disclosure

This project was built with assistance from an AI coding assistant (Antigravity) for architecture scaffolding, TypeScript/React implementation, procedural Web Audio synthesis, bot verification scripts, and documentation drafts. All gameplay rules, balance checks, and manual verification results are documented transparently.
