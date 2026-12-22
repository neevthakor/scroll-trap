Scroll Trap turns my real struggle with doomscrolling and procrastination into a playable battle for attention. Players experience how ‘just five minutes’ destroys their day, then learn to recover through small-task planning, focus sessions, controlled breaks, and distraction blocking.

## Overview

**Scroll Trap: Escape the Feed** is a browser game built for LARPATHON under the theme *"Turn Your Real Problem Into a Playable Game."* Players try to finish five everyday tasks between 8:00 AM and midnight—fixing a bug, finishing an internship task, writing an assignment, studying for an exam, and exercising—while resisting escalating fictional phone notifications.

## Inspiration

My real problem is familiar to a lot of students and builders: I pick up my phone for "five minutes," lose hours, and postpone studying, internship work, coding, exercise, and sleep. Saying "just stop scrolling" never works, so I wanted a game that makes the *mechanism* of doomscrolling physically felt—especially how feeds hide the passage of time and how switching back to work carries a refocus cost.

## How It Works

The game alternates between two contrasting worlds across a 150-second day (or 75 seconds with `?demo=1`):

1. **The Desk:** Calm blue room with a warmly lit desk and an interface with only four visible HUD items—clock, focus, energy, and the in-run combo. Players hold the Work button (or `Space`) to advance their selected task. Switching incomplete tasks costs 2 seconds of refocusing.
2. **The Feed:** Tapping a notification expands it to fill the entire screen. The clock, tasks, and resources disappear completely while the day silently runs at **4× speed**. Players swipe through endless colorful original cards (including unresolved *"Wait for Part 2"* cliffhangers) with rising-pitch Web Audio pop sounds. Escaping requires holding a quiet **"Put it down"** button for 1.5 seconds.
3. **The Reveal:** On exit, audio drops to silence and the screen confronts you with the real elapsed cost (for example: *"You said 5 minutes. It was 2h 34m."*), the shifted time of day, and any deadlines passed while scrolling.
4. **Late-Night Choice (10:30 PM):** Choose between *"Put the phone away and sleep"* (ending early with a rest bonus) or *"One more episode"* (dropping straight back into the Feed).
5. **Two-Timeline Debrief:** Results compare **"Your day"** against a simulated focused player using the same deterministic seed and task plan, alongside a behavior-chosen takeaway and one concrete action for tonight: *"Put your phone in another room for one 25-minute session."*

## Mechanics as Doomscrolling

- **Hidden clock + 4× time scale:** Models time blindness once you open a vertical feed.
- **Unresolved "Wait for Part 2" cards + rising pop audio:** Captures variable reward and cliffhanger loops without copying any real social platform.
- **Hold 1.5 s to "Put it down":** Creates physical exit friction matching the effort of locking your phone mid-scroll.
- **Rebound notification after exiting the Feed:** Captures the habit chain (*"The problem was not one notification. It was the chain that followed."*).
- **2 s refocus penalty on task switch:** Captures context-switching overhead.
- **Morning → Afternoon → Evening escalation & buzzing alerts:** Shows how ignored pings slowly erode mental bandwidth and clutter the workspace.

## How It Teaches a Solution

Rather than lecturing, the game rewards real-world self-regulation tools directly on the Desk:
- **Two-Minute Start (`1`)** models breaking inertia via the smallest first step (*"Reproduce it"*, *"Read the ticket"*, *"Write the title"*, *"Open chapter 1"*, *"Wear shoes"*).
- **Focus Mode (`2`)** shows how silencing inputs both calms visual clutter and multiplies output (`1.3×`).
- **Controlled Break (`3`)** contrasts an intentional, bounded recharge (+25 energy, −30 game min) against unplanned scrolling.
- **Phone Away (`4`)** demonstrates the power of physically removing distractions once the evening wave hits.

## Technologies Used

- React 18 & TypeScript
- Vite
- Tailwind CSS 3
- Lucide React
- Native Web Audio API, original generated desk artwork and CSS 2.5D effects
- Versioned browser saves for progress, best score, audio and motion preferences

## Challenges We Faced

- **Keeping the Desk readable on `360×640` mobile screens without page scroll** while ensuring up to three escalating notifications never overlap the Pause button, the Work hold button, or their own 44 px close targets. Solved with a compact two-row mobile HUD header and a horizontally scrollable alert area above the task list.
- **Preventing `Space` and `Enter` input bugs** (like `Space` re-activating a previously clicked task button or `Enter` firing twice). Solved by intercepting `Space` cleanly inside active gameplay, avoiding any global `Enter` listener, and blocking text selection and long-press menus on hold buttons.
- **Windows Application Control blocked Rollup's native `.node` binary during `vite build`.** Solved cleanly by switching Rollup to the official `@rollup/wasm-node@4.71.1` package via `package.json` `overrides`.
- **Balancing the first bot pass:** Our initial tuning let a `Beginner` bot who fell into the Feed for 2h 22m still finish 4/5 tasks and earn `Attention Master` (2277 pts). Tightening `FOCUS_RECOVERY_PER_SEC` (`2.6` → `1.3`), raising `SCORE_FEED_MINUTE_PENALTY` (`2.2` → `3.5`), and adjusting rank thresholds separated `Focused` (5/5, `Attention Master`), `Beginner` (3/5, `Focus Fighter`), and `Click-everything` (0/5, `Feed Captive`).
- **TypeScript literal inference on `BALANCE.DEFAULT_SEED`:** Using `as const` narrowed `createInitialState`'s default parameter to literal `20261222`, fixed by explicitly typing `seed: number = BALANCE.DEFAULT_SEED`.

## Accomplishments

- Built a self-contained browser game with a pure reducer (`src/game/reducer.ts`), centralized constants (`src/config/balance.ts`), and single delta-time loop with tab-hide auto-pause.
- Implemented deterministic seeded simulation so the results screen compares the player with a simulated focused player using the same seed and tasks.
- Verified core balance behavior headlessly with three scripted bots (Focused, Beginner, Click-everything).

## What I Learned

- Pure reducers paired with a deterministic PRNG (`Mulberry32`) make both counterfactual timeline comparisons and automated balance testing straightforward.
- Removing UI chrome (especially the clock) changes how a player *feels* about time far more powerfully than adding warning labels.
- Enforcing silence right before showing the time-lost reveal makes the transition hit much harder than playing an alarm.

## Future Work

- Extend the optional custom first task to a full editable task list.
- Shareable end-of-day timeline comparison cards (PNG export).
- More scenarios beyond Exam Eve, Internship Deadline and Weekend Reset.
- Subtle haptic vibration patterns via the Vibration API on supported mobile browsers.

## Links

- Live Demo: `[ADD LIVE VERCEL URL]`
- [Source code](https://github.com/neevthakor/scroll-trap)
- Demo Video: `[ADD VIDEO URL]`
