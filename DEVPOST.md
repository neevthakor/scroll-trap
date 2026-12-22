Scroll Trap turns my real struggle with doomscrolling and procrastination into a playable battle for attention. Players experience how ‘just five minutes’ destroys their day, then learn to recover through small-task planning, focus sessions, controlled breaks, and distraction blocking.

## Overview

**Scroll Trap: Escape the Feed** is a browser game built for LARPATHON under the theme *"Turn Your Real Problem Into a Playable Game."* Players try to finish five everyday tasks between 8:00 AM and midnight—fixing a bug, finishing an internship task, writing an assignment, studying for an exam, and exercising—while reading and filtering fictional phone notifications.

## Inspiration

My real problem is familiar to students and builders: I pick up my phone for "five minutes," lose hours, and postpone studying, internship work, coding, exercise, and sleep. I also noticed that reflexively blocking *every* notification isn't realistic either—sometimes a mentor moves a deadline or a course checklist changes. I wanted a game that models both the pull of a quick scroll when you're tired and the cost of tuning everything out blindly.

## How It Works

The game alternates between two contrasting worlds across a 150-second day (or 75 seconds with `?demo=1`):

1. **The Desk:** Calm blue room with a warmly lit desk and a minimal HUD (clock, focus, energy—no coins, shop, streaks, or daily challenges). Players hold **Work** (or `Space`) to advance their selected task. Switching incomplete tasks costs 2 seconds of refocusing.
2. **Tempting Alerts & Important Messages:**
   - When energy or focus runs low, ordinary alerts offer **"Quick break? Just 5 min"** with a genuine instant lift (+14 energy, +10 focus)—then hide the clock and charge **4× time** and a **−30 focus** crash when you leave.
   - Dismissing an alert requires holding `×` (or `X`), and the hold grows longer as focus drops (`0.25 s` → `1.25 s`). Dismissing grants **0 points** and **0 focus**.
   - Two important messages (*Maya · Team lead* and *Prof. Nair · Course portal*) look just like ordinary alerts. Blindly dismissing them or wiping them with **Phone Away** causes rework, focus loss, and a score penalty. Opening one handles it cleanly—and offers a tempting Feed link right inside.
3. **The Feed:** Tapping a regular alert (or the Feed link inside a message) expands fullscreen, hides the clock/tasks/resources, and accelerates time to **4× speed**. Escaping requires holding **"Put it down"** for 1.5 seconds.
4. **The Reveal:** On exit, audio drops to silence and confronts you with the real elapsed time (and the delayed focus crash if you took the "quick break" offer), shifted daylight, and crossed-out deadlines.
5. **Late-Night Choice (10:30 PM):** Choose between *"Put the phone away and sleep"* (rest bonus) or *"One more episode"*.
6. **Results & Tonight Plan:** Compares **"Your day"** against **"Ideal day (bot)"** (perfect discipline, same seed and tasks, reads every important message, never opens the Feed). Players choose their main trigger (**Boredom**, **Stress**, **Hard task**, or **Bedtime**) to get one matching **"If ___, then I will ___"** plan for tonight.

## Mechanics as Doomscrolling

- **Instant lift, delayed bill:** Low-energy/focus "Quick break? Just 5 min" offers give immediate relief before hiding the clock and draining focus on exit.
- **Fatigue-scaled hold-to-dismiss:** Resisting a ping takes longer when you are already unfocused, and reflexively dismissing earns zero points.
- **Hidden important messages:** Forces real attention rather than blind swipe-away habits.
- **Hidden clock + 4× time scale + rebound alerts:** Models time blindness and the habit chain after putting the phone down.
- **Hold 1.5 s to "Put it down" + 2 s refocus penalty:** Models exit friction and context-switching cost.

## How It Teaches a Solution

- **Two-Minute Start (`1`)** reduces starting friction using each task's tiny first step.
- **Focus Mode (`2`)** silences new pings and calms clutter (1.3× speed).
- **Controlled Break (`3`)** contrasts a bounded recharge (+25 energy, −30 game min) against unplanned scrolling.
- **Phone Away (`4`)** clears everything for 20 s—powerful once important updates are checked, costly if used blindly.
- **If-Then trigger plan** turns the game run into one concrete habit cue for tonight.

## Technologies Used

- React 18 & TypeScript
- Vite & Tailwind CSS 3
- Lucide React
- Native Web Audio API, local WebP desk artwork, CSS 2.5D effects, and self-hosted Fontsource fonts
- `localStorage` for best score, audio, motion, and selected tonight trigger

## Challenges Faced

- **Keeping the Desk readable on `360×640` mobile screens without page scroll** while keeping alerts clear of Pause, Work, and 44 px close targets.
- **Preventing `Space` / `Enter` double-activation** on hold buttons and focused task cards.
- **Windows Application Control blocked Rollup's native `.node` binary during `vite build`**, resolved by overriding `rollup` to `@rollup/wasm-node@4.71.1`.
- **Making "always dismiss" genuinely fail:** Removing dismissal points/focus bonus alone wasn't enough until blind dismissal and Phone Away also incurred real penalties on disguised important messages and `Attention Master` required zero missed important updates.
- **Restoring deadlines on replay:** Because `mentor_deadline` shifts task #2's deadline dynamically, storing `baseTasks` in `GameState` prevented shifted deadlines from leaking into `PLAY_AGAIN`.

## Accomplishments

- Pure reducer (`src/game/reducer.ts`) with centralized tuning (`src/config/balance.ts`) and deterministic seeded simulation.
- Headless verification covering `Ideal day (bot)`, `Always-dismiss`, `Beginner`, and `Click-everything` bots plus state-machine assertions for hold-to-dismiss, tempting offers, important messages, Phone Away penalties, and clean replay reset.
- Removed coins, shop, streaks, and daily challenges from the UI so the whole experience focuses directly on attention tradeoffs.

## What I Learned

- Pure reducers paired with a deterministic PRNG (`Mulberry32`) make bot comparison and design testing fast and honest.
- If a player can win simply by spamming dismiss on everything, the game rewards reflex instead of attention. Disguising two real messages changes how you read every ping.
- Giving a real short-term boost on the "quick break" offer makes the Feed genuinely tempting—and makes the silent time reveal hit much harder.

## Future Work

- Live user playtesting to tune the tempting offer thresholds and hold-to-dismiss curve.
- Update screenshots in `docs/` to match the streamlined no-shop, trigger-picker UI.
- Full editable multi-task custom plans and shareable PNG timeline comparisons.

## Links

- Live Demo: `[ADD LIVE VERCEL URL]`
- [Source code](https://github.com/neevthakor/scroll-trap)
- Demo Video: `[ADD VIDEO URL]`
