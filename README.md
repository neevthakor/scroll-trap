# Scroll Trap: Escape the Feed

**Theme:** LARPATHON — *"Turn Your Real Problem Into a Playable Game."*

![Scroll Trap title screen](docs/landing.jpg)

## My Real Problem

I pick up my phone for "five minutes," lose hours, and end up postponing studying, internship work, coding, exercise, and sleep.

---

## Player Guide (Step by Step)

Your goal is to finish **five tasks between 8:00 AM and midnight** (`150` real seconds in a standard run, or `75` real seconds in `?demo=1` mode) while handling phone notifications honestly.

### 1. Plan Your Day (Landing Screen)
- Open the scenario selector above **Start Your Day** to pick:
  - **Classic Day** — code, internship work, assignment, exam study, and exercise.
  - **Exam Eve** — earlier noon deadline to practice under exam pressure.
  - **Internship Deadline** — earlier crash/fix/demo schedule.
  - **Weekend Reset** — chores, planning, reading, and stretching.
- Optionally enter a custom **first task title** (max 24 chars) and **tiny first step** (max 32 chars). Leaving both blank keeps the default task. Changes last for your session only.

### 2. Work at the Desk
- Click any task card to select it. Switching between two **incomplete** tasks costs **2 seconds of refocusing** (no progress). Selecting after finishing a task is free.
- **Hold the Work button or `Space`** to progress. Releasing keeps your progress.
- Top HUD tracks three things:
  - **Clock** (warm yellow) — always visible on the Desk.
  - **Focus** (cyan, `0–100`) — work speed is `0.5 + focus / 200`. Slowly recovers while working (`+1.3/s`), drains when ignored notifications buzz (`−2.8/s` per buzzing alert).
  - **Energy** (green/coral, `0–100`) — drains `0.7/s` while working. Below **25**, work speed is **halved**.

### 3. Read Notifications Before You Dismiss
- Alerts escalate across the day: **morning** (every `12 s`), **afternoon** (every `7 s`), and **evening/night** (every `4 s`). Up to 3 appear at once; ignored pings buzz after `6 s`.
- **Two important messages look identical to ordinary alerts:**
  - **Maya · Team lead** — moves your second task's deadline **2 hours earlier**.
  - **Prof. Nair · Course portal** — updates the checklist on your third task.
- **What happens based on your choice:**
  - **Open (tap) an important alert** → handles it cleanly with zero penalty (and grants **+8%** clarity on the checklist update), pauses the clock while you read, and shows a tempting Feed link right inside—take **"Back to desk"** to stay safe.
  - **Blindly dismiss it (hold `×`) or wipe it with Phone Away (`4`)** → **−12 focus**, **−15% progress** (or **+4 s** extra work if near 0%), and **−220 points**.
  - **Hold `×` (or `X`) on an ordinary alert** → dismisses it cleanly for **0 points** and **0 focus**. The hold grows longer as focus drops: **`0.25 s`** at 100 focus → **`1.25 s`** at 0 focus.

### 4. Watch Out for the Honest-Looking Offer & The Feed
- When your **energy drops below 62** or **focus drops below 58**, ordinary alerts offer **"Quick break? Just 5 min"** with an instant **+14 energy / +10 focus** lift.
- Tapping a regular alert (or the Feed link inside an important message) expands **The Feed** fullscreen:
  - Clock, tasks, focus, and energy **disappear completely**.
  - The day silently accelerates to **4× speed**.
  - Swipe through endless original cards (including unresolved *"Wait for Part 2"* cliffhangers).
- **How to escape:** Hold **"Put it down"** (or `Space`) for **1.5 seconds**.
- **The Reveal:** Audio cuts to silence and shows how much time really vanished, the shifted daylight, crossed-out deadlines, and—if you took the "quick break" offer—the delayed **−30 focus** crash. A short rebound notification follows soon after returning to the Desk.

### 5. Focus Tools (Keys `1`–`4`)

| Key | Tool | Effect | Limit / Tradeoff |
|---|---|---|---|
| `1` | **Two-Minute Start** | `+15%` instant progress on the selected task using its first step | Once per task |
| `2` | **Focus Mode** | Blocks new alerts and buzz drain for `10 s`, **`1.3×`** work speed | `25 s` cooldown |
| `3` | **Controlled Break** | **`+25` energy**, brief `2.2 s` breathing pause that ends by itself | Costs `30` game min · `20 s` cooldown |
| `4` | **Phone Away** | Clears all active alerts and gives `20 s` of silence | Once per day · **misses any unread important alert on screen!** |

### 6. Late-Night Choice (10:30 PM) & Results
- At **10:30 PM**, choose between:
  - **Put the phone away and sleep** — ends the day immediately with a **+240 pt** rest bonus.
  - **One more episode** — sends you straight into the Feed at 4× speed with midnight approaching (**−140 pt** penalty).
- On the **Results** screen:
  - Compare **"Your day"** against **"Ideal day (bot)"** — a deterministic bot with **perfect discipline** (same seed and tasks, reads every important message, never opens the Feed). It is a game comparison, not a real-world productivity prediction.
  - Pick your main trigger (**Boredom**, **Stress**, **Hard task**, or **Bedtime**) to generate one matching **"If ___, then I will ___"** plan for tonight. Saved locally in `localStorage`.

---

## Scoring & Ranks

No coins, shop, streaks, or daily challenges are in the UI. Score measures task progress, attention discipline, and rest:

| Event | Points |
|---|---:|
| Task finished | `+240` |
| Task finished on or before deadline | `+100` |
| Important update opened & handled | `+120` |
| Sleeping at 10:30 PM | `+240` |
| Dismissing an ordinary alert | `0` |
| Switching incomplete tasks | `−15` |
| Entering The Feed | `−80` (+ `−3.5` per game min lost) |
| Choosing "One more episode" | `−140` |
| Missing an important update (blind dismiss / Phone Away) | `−220` |

*Total score is clamped to a minimum of `0`.*

| Rank | Requirement |
|---|---|
| **Feed Captive** | `< 400` pts |
| **Recovering Scroller** | `400 – 1099` pts |
| **Focus Fighter** | `1100+` pts (or `1950+` with missed important updates) |
| **Attention Master** | `1950+` pts **and** `0` missed important updates (shows confetti unless reduced motion is on) |

---

## Controls

| Input | Action |
|---|---|
| Click task card | Select task (`2 s` refocus penalty if switching incomplete tasks) |
| Hold **Work** button or `Space` | Progress the selected task |
| `1` | Two-Minute Start (`+15%`, once per task) |
| `2` | Focus Mode (`10 s` calm, `1.3×` speed) |
| `3` | Controlled Break (`+25` energy, `−30` game min) |
| `4` | Phone Away (`20 s` silence, once per day) |
| Hold **×** or `X` | Dismiss top notification (`0.25 s` → `1.25 s` as focus drops) |
| Tap notification body | Open important message, or enter The Feed on regular alerts |
| Swipe / Wheel / `↓` `↑` / `J` `K` / **Next** | Move between cards inside The Feed |
| Hold **Put it down** or `Space` (`1.5 s`) | Escape The Feed and trigger the time reveal |
| `Escape` | Pause / Resume (works everywhere except landing) |
| `Enter` | Activates only the natively focused button (never double-fires) |

---

## Quick Strategy Tips

- Start with **Two-Minute Start (`1`)** on early-deadline tasks so you beat the noon/afternoon ramp.
- **Never mash `X` without reading**—check sender names for *Maya · Team lead* and *Prof. Nair · Course portal*.
- Wait to hit **Phone Away (`4`)** until after you have checked both important updates (or when you can afford the tradeoff).
- Take a **Controlled Break (`3`)** before energy drops under `25`, instead of accepting a tempting *"Quick break? Just 5 min"* Feed offer.
- Use **Focus Mode (`2`)** on your longest tasks (`Study for exam`, `Assignment`, `Internship task`).

---

## Features & Tech Stack

- Two-world transition with 4× hidden clock distortion and silent time-loss reveal
- Pure TypeScript reducer (`src/game/reducer.ts`) + centralized balance config (`src/config/balance.ts`)
- Seeded deterministic PRNG (`Mulberry32`) for reproducible runs and fair `"Ideal day (bot)"` comparison
- Single `requestAnimationFrame` delta-time loop with tab-hide auto-pause (`visibilitychange`)
- Procedural Web Audio API synthesizer (swipe pops, buzzes, calm chimes, silent reveal cut, last-20 s faint heartbeat) with mute toggle
- Reduced motion toggle in Settings and Pause (system `prefers-reduced-motion` always takes precedence)
- Responsive layout down to `360×640` mobile screens; horizontal scroll for stacked alerts, vertical swipe for Feed cards
- Offline service worker generated automatically after `npm run build` via `scripts/offline.mjs`
- **Stack:** React 18, TypeScript, Vite 6, Tailwind CSS 3, Lucide React, Web Audio API, Fontsource (`Lilita One`, `Nunito Variable`), local WebP room art

---

## Setup, Build & Verify

```bash
npm ci                   # Install locked dependencies
npm run dev              # Start dev server (http://localhost:5173/)
# Add ?demo=1            # 75 s fixed-seed day for recording demos
# Add ?seed=12345        # Optional custom deterministic seed
npm run verify:bots      # Run headless bots + reducer state assertions
npm run verify:progress  # Run legacy progress module checks
npm run build            # Type-check (tsc -b), build dist/, and generate offline sw.js
npm run preview          # Preview production build locally
```

### Latest Automated Bot Check (`npm run verify:bots`, headless only)

| Bot | Tasks | Score | Rank | Important | Feed Time Lost | Slept |
|---|---:|---:|---|---|---:|---|
| `Ideal day (bot)` | 5/5 | 2180 | Attention Master | 2/2 (0 missed) | 0m | Yes |
| `Always-dismiss` | 5/5 | 1500 | Focus Fighter | 0/2 (2 missed) | 0m | Yes |
| `Beginner` | 2/5 | 363 | Feed Captive | 1/1 (0 missed) | 2h 22m | Yes |
| `Click-everything` | 0/5 | 0 | Feed Captive | 2/2 (0 missed) | 14h 22m | No |
| `Ideal (demo 75s)` | 3/5 | 1500 | Focus Fighter | 2/2 (0 missed) | 0m | Yes |

*(These are automated headless reducer checks, not human playtest results.)*

---

## Storage & Offline Notes

- No accounts, servers, ads, tracking, or real notifications.
- `localStorage` keys used:
  - `scroll_trap_best_score_v1` — best score
  - `scroll_trap_muted_v1` — audio mute state
  - `scroll_trap_motion_v1` — reduced motion preference
  - `scroll_trap_trigger_v1` — selected tonight trigger on Results
- Clearing site data resets these preferences. Private browsing may disable persistence safely without crashing.
- The production build installs a service worker (`sw.js`) on HTTPS or `localhost` so reloads work offline once cached. Close old tabs to activate a new version.

---

## Troubleshooting

- **Windows Application Control blocks Rollup `.node` binary during `npm run build`:** Already handled in `package.json` via `"overrides": { "rollup": "npm:@rollup/wasm-node@4.71.1" }`. Run `npm ci` if you see a native addon error.
- **No sound playing:** Browsers block Web Audio until the first click/keypress. Check the sound toggle in the top bar or Pause menu.
- **Game pauses automatically:** Switching browser tabs triggers `visibilitychange` auto-pause. Press `Escape` or click **Resume**.
- **Want to reset a run completely:** Pause → **Restart day** (or **Play Again** on Results). Both restore original task deadlines cleanly.

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. In Vercel, click **Add New → Project** and import `neevthakor/scroll-trap`.
3. Vercel detects **Vite** automatically (`Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy**.
5. Optional CLI deploy:
   ```bash
   npx vercel --prod
   ```

### Pre-Submission Devpost Checklist

- [ ] Replace live URL, GitHub URL, and demo video placeholders in `DEVPOST.md`.
- [ ] Record the 75 s demo video using `?demo=1` (script below).
- [ ] Play through manually on desktop and a `360×640` mobile viewport (verify touch swipe, audio, important messages, tempting offer, and Results trigger picker).
- [ ] Refresh screenshots in `docs/` (`desk.jpg`, `feed.jpg`, `reveal.jpg`, `results.jpg`) to match the streamlined UI without coins/shop/streaks.

---

## Demo Video Script (`75 s` — open with `?demo=1`)

| Time | Shot |
|---|---|
| 0–8 s | "I only meant to check my phone for five minutes." Tap the notification. |
| 8–22 s | Swipe the Feed, then show the silent time reveal. |
| 22–45 s | Desk: hold to work, Two-Minute Start (`1`), read an important update, hold `×` to dismiss. |
| 45–60 s | Focus Mode (`2`), Phone Away (`4`), finish a task. |
| 60–75 s | Results: **"Your day"** vs **"Ideal day (bot)"**, takeaway, and tonight's If/Then plan. |

---

## Screenshots

[The Desk](docs/desk.jpg) · [The Feed](docs/feed.jpg) · [Time reveal](docs/reveal.jpg) · [Results](docs/results.jpg)

*(Note: existing screenshots in `docs/` reflect the earlier UI layout captured prior to removing coins/shop/streaks and adding the trigger selector.)*

---

## Artwork, Credits & AI Disclosure

Notifications, Feed cards, simulation, and procedural Web Audio effects are original to Scroll Trap. The [room artwork](public/desk.webp) was generated for this game (see [art prompt](docs/art.md)). Lilita One and Nunito are self-hosted via Fontsource under the SIL Open Font License (see [notices](public/licenses.txt)).

This project was built with AI coding assistant help (Antigravity and Codex) for scaffolding, TypeScript/React implementation, procedural Web Audio synthesis, bot verification scripts, and documentation drafts.
