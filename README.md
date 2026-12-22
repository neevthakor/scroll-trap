# Scroll Trap: Escape the Feed

**Theme:** LARPATHON — *"Turn Your Real Problem Into a Playable Game."*

> **Can you finish your goal before the feed steals your day?**

![Scroll Trap title screen](docs/landing.jpg)

## My Real Problem

I pick up my phone for "five minutes," lose hours, and postpone studying, internship work, coding, exercise, and sleep. Scroll Trap turns that cycle into a **60–90 second playable browser game (`Escape the Day`)** connected to an optional **real, self-reported Focus Quest**.

---

## Play `Escape the Day` (Core Loop)

```text
CHOOSE A SCENARIO → 3 MINI-CHALLENGES & NOTIFICATION CHOICES → FINAL CHOICE → RESULTS & SCORE BREAKDOWN → PLAY AGAIN OR START A REAL FOCUS QUEST
```

### Eight Scenarios + Custom Story Builder
- **Exam Tomorrow** (`4:00 PM → 7:30 PM` simulated) — review Chapter 1 before the evening mock quiz.
- **Internship Deadline** (`9:30 AM → 1:00 PM` simulated) — submit a dataset summary before standup.
- **Coding Challenge** (`5:00 PM → 8:30 PM` simulated) — fix a failing checkout bug before the demo.
- **Fitness & Sleep Reset** (`8:00 PM → 11:00 PM` simulated) — move your body and protect bedtime.
- **Creative Side Project** (`6:00 PM → 9:30 PM` simulated) — export a rough cut or portfolio draft.
- **Clean Room & Reset** (`11:00 AM → 2:30 PM` simulated) — tidy your desk, laundry, and groceries.
- **Job Application Sprint** (`10:00 AM → 1:30 PM` simulated) — tailor one resume and apply without comparison.
- **Deep Reading Hour** (`7:00 PM → 10:00 PM` simulated) — read 20 pages without tab switching.
- **Custom Story Builder (local rule-based generator, NOT an LLM):** enter your own goal, life area (`Study`, `Work`, `Fitness`, `Creative`, `Life & Chores`), biggest distraction pull (`Short videos`, `Group chats`, `Shopping drops`, `Hot takes & news`, `Shows & streaming`), pace (`Gentle`, `Realistic`, `Tight`), and deadline hour to generate a tailored 3-round run locally with zero external APIs.

### Three Playable Mini-Challenge Types (5–15 s each, zero speed penalty!)
1. **Priority Sort** — pick the clearest, smallest first step from 4 options.
2. **Focus Sequence** — study a 3-step loop calmly as long as you want, click **I’m ready**, then rebuild the order (extra distractor included).
3. **Distraction Detective** — inspect 3 fictional notifications and choose the one that genuinely matters.

Wrong choices give a hint, cost **`−10m` simulated time** and **`−8` focus**, and let you **retry** immediately (never trapping the player).

### Notification Choices & The Feed Trap
Between mini-challenges, an interruption offers three meaningful choices:
- **Read Message (`−10m` sim)** — spend a small amount of simulated time to inspect the message; important clues boost progress (`+12%`) and focus (`+8`).
- **Dismiss (`0m` sim)** — save time, though dismissing an important clue hurts your margin.
- **Open Feed** — enters the fullscreen swipeable Feed with 3D stacked cards. Each swipe adds **`+15m` simulated time** plus passive simulated drift (`18m/s` sim). An explicit **`Leave Feed (Esc)`** button is always visible at the bottom. Leaving triggers the silent **time-loss Reveal**.

### Final Choice
Before results, choose your finish:
- **Ship focused draft & rest** (`+100` rest bonus, `+20m` sim)
- **Push through one final sprint** (`+18%` progress, `−20` energy, `+35m` sim)
- **Quick scroll break first** (enters the Feed one last time!)

---

## Scoring Rules (with Example)

All constants live in `src/config/escapeBalance.ts`.

| Rule | Points |
|---|---:|
| Challenge solved | `+150` each (3 per run = up to `+450`) |
| First-try bonus | `+40` each (up to `+120`) |
| Goal achieved (`on time` & `≥ 75%` progress) | `+250` (`+100` partly achieved if `≥ 50%`) |
| Important update read | `+100` |
| Restful finish (`Ship focused draft & rest`) | `+100` |
| Important update missed | `−80` |
| Simulated Feed time | `−2` per simulated minute |

**Example (perfect no-Feed run, 3/3 first-try challenges, read important update, shipped & rested):**
`450 + 120 + 250 + 100 + 100 = 1,020 pts` → **Goal achieved** (`+25` Focus Coins in normal mode, `0` in Demo Mode).

---

## Demo Mode (`?demo=1` or Landing Toggle)

- Fixed seed (`20261222`) and canonical round order for repeatable 60–90 s hackathon demos.
- Player still solves every challenge and makes every choice manually (zero fake clicks).
- Clearly labelled **`DEMO MODE`** — awards **0 permanent coins**, does not increment `gamesPlayed`, and offers an optional **15s Demo Preview** inside Focus Quest (never counted as a real quest or streak).

---

## Optional Real Focus Quest (Self-Reported)

Bridge from the game into your actual day — **never required to enjoy or finish Escape the Day**:
- Enter a real task (`max 60 chars`), tiny first step (`max 90 chars`), and pick `2`, `5`, `10`, or `15` min.
- Calm timestamp-based countdown with Pause/Resume, refresh/background recovery, backwards clock jump safety, and early exit confirmation.
- Self-reported check-in (*Yes, I completed it* / *I made some progress* / *Not yet* + optional distraction tag).
- Transparent participation reward: `+20` Focus Coins for any finished timed quest + honest check-in (`+5` progress / `+10` completed bonus). Max **1** Focus Quest streak day per local calendar date, separate from simulated game scores.

---

## Progression, Data Storage & Honest Limits

- Single wallet in `localStorage` (`scroll_trap_progress_v1`, schema **`version: 3`**).
- Automatic migration preserves `v1` and `v2` saves (`coins`, `owned`/`equipped` cosmetics, `unlocked` badges, `questStreak`, `totalQuests`, `questHistory`, and legacy simulation stats).
- Corrupted, outdated, or unavailable `localStorage` falls back safely in memory.
- **Activity Tracker (`scroll_trap_activity_v1`):** Measures **only** browser tab visibility (`Tab Away`), in-app Feed scrolling (`In Feed`), `Focused`, and `Idle` time locally. Cannot observe other apps, phone locks vs. tab switches, or off-screen productivity. Moved to the **Activity** dialog on Landing so gameplay stays uncluttered.
- **AI Distinction:** **Zero in-game AI.** All scenarios, challenges, notifications, Feed cards, and legacy comparison bot (`src/game/simulation.ts`) are deterministic rule-based code. AI assistants (Antigravity and Codex) were used only during development for scaffolding, code, tests, and docs.
- **Hackathon Rules Note:** No external hackathon rules document exists in this repository, so whether an AI mode is required externally could not be confirmed from repo files.

---

## Tech Stack

- React 18, TypeScript (`strict`), Vite 6 (`@rollup/wasm-node@4.71.1` override for Windows App Control)
- Tailwind CSS 3, Lucide React
- Web Audio API (procedural, zero external audio assets)
- Self-hosted fonts (`Lilita One`, `Nunito Variable`) & local WebP desk artwork (`public/desk.webp`)
- Postbuild offline service worker (`scripts/offline.mjs` → `dist/sw.js`)

---

## Run, Test & Deploy

```bash
npm ci                     # Install locked dependencies
npm run dev                # Start dev server (add ?demo=1 for repeatable demo mode)
npm run verify:escape      # Escape the Day challenges, Feed/no-Feed, scoring, demo 0-reward, v2->v3 migration
npm run verify:story-quest # Focus Quest validation, timestamp timer, clock-jump safety, reload restore
npm run verify:progress    # v1/v2->v3 migration, quest rewards, idempotency, streak cap, storage safety
npm run verify:tracker     # Real-time activity tracker transitions, rollover, clock safety
npm run verify:bots        # Legacy deterministic simulation bot & reducer checks
npm run build              # Type-check (tsc -b), build dist/, and generate offline sw.js
npm run preview            # Preview production build locally
```

### Deploy on Vercel
No environment variables or backend services are required.
1. Push your branch to GitHub.
2. In Vercel, import `neevthakor/scroll-trap` (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Deploy (or run `npx vercel --prod`).

---

## Hackathon Submission Materials

### Short Devpost Description
> **Scroll Trap: Escape the Feed** is a 60–90 second playable browser game about social media distraction. Pick a relatable scenario (*Exam Tomorrow*, *Internship Deadline*, or *Coding Challenge*), solve quick mini-challenges (*Priority Sort*, *Focus Sequence*, *Distraction Detective*), choose how to handle incoming notifications (read clues, dismiss noise, or risk the swipeable 3D Feed where each swipe burns simulated time), and make a final push-vs-rest call. After seeing a transparent score breakdown, players can optionally launch a calm, self-reported **Real Focus Quest** (2–15 min) with a DailyQuest-inspired reward and streak system—no logins, no ads, and zero fake AI.

### 90-Second Demo Script (`?demo=1`)
| Time | Shot |
|---|---|
| 0–10 s | Landing screen (`Play Escape the Day`, `Start a Focus Quest`, Demo Mode badge). Click `Play Escape the Day` → 3-step *How it works*. |
| 10–25 s | Pick **Exam Tomorrow**, solve **Priority Sort** and **Focus Sequence** (show `I'm ready` → rebuild). |
| 25–40 s | On **Course Portal** notification, click **Read Message** (show `+12% progress` clue reward). |
| 40–55 s | Solve **Distraction Detective**, then tap **Open Feed** on a distracting alert. Swipe 2 cards (show `+15m sim/swipe`), click **`Leave Feed (Esc)`**, watch the silent time-loss Reveal. |
| 55–70 s | Make the **Final Choice** (`Ship focused draft & rest`), show the **Results** screen with exact score breakdown & `0` coins in Demo Mode. |
| 70–90 s | Click **Try a Real Focus Quest**, show the setup + optional **15s Demo Preview** timer → honest self-reported check-in + Progress/Shop/Activity dialogs. |

### Suggested Screenshots
1. Landing screen (desktop + `360×640` mobile)
2. `Escape the Day` mini-challenge (`Focus Sequence` or `Distraction Detective`)
3. Notification choice card (`Read Message` / `Dismiss` / `Open Feed`)
4. Fullscreen 3D stacked Feed (`+15m sim/swipe` + `Leave Feed`) & Reveal screen
5. `Escape the Day` Results with visible score rules breakdown
6. Optional Real Focus Quest timer & honest Check-In

*(Note: existing images in `docs/` were captured before `Escape the Day` and should be refreshed before final submission.)*
