# Scroll Trap: Escape the Feed

**Theme:** LARPATHON — *"Turn Your Real Problem Into a Playable Game."*

> **Experience how distraction steals your time—and take one small real-world step to get it back.**

![Scroll Trap title screen](docs/landing.jpg)

## My Real Problem

I pick up my phone for "five minutes," lose hours, and postpone studying, internship work, coding, exercise, and sleep. Holding down a button on an imaginary task in a game does not help someone start their *real* task—so Scroll Trap pairs a short simulated distraction story with a real, timed Focus Quest and honest self-reported reflection.

---

## The Two-Part Journey

```text
PLAY A SHORT STORY → SEE THE COST OF DISTRACTION → START A REAL FOCUS QUEST → REFLECT HONESTLY → EARN PROGRESS
```

### Part 1: Short Distraction Story (~30–45 seconds, simulated)
- Pick one scenario: **Internship assignment**, **Exam prep**, or **Coding task**.
- Four relatable notifications arrive—no button holding! Choose:
  - **Open Feed** — transitions into the fullscreen Feed (clock hidden, simulated time runs **4× faster**, swipeable cards with pop sounds). Hold **Put it down** for `1.5 s` to escape and see the silent time-loss reveal.
  - **Dismiss** — skip the alert and keep moving your simulated task forward.
  - **Read Message** (on important updates like a mentor moving standup or a teammate sharing a stack trace) — subtly marked so reading feels fair without removing judgment.
- If you never open the Feed, you are never forced into it—the story reaches a meaningful ending recognizing your choice.
- Story ending clearly labels all time losses and deadlines as **simulated**, shows one takeaway, and offers a prominent **`Start a Real Focus Quest`** button.

### Part 2: Real Focus Quest (self-reported, no login)
1. **Setup:** Enter your own task (`max 60 chars`), your smallest first step (`max 90 chars`), and choose **`2`**, **`5`**, **`10`**, or **`15` minutes**.
2. **Active Session:** A calm, distraction-free screen with a large **timestamp-based countdown**, `"Put your phone away and work on your first step."`, Pause/Resume, End session early (with confirmation), and optional mute toggle. No holding, tapping, or watching the screen required.
3. **Honest Check-In:** When the timer ends, report `"Did you complete your first step?"` (`Yes, I completed it`, `I made some progress`, or `Not yet`) and optionally `"What distracted you?"` (`Notifications`, `Boredom`, `Stress`, `The task felt too difficult`, `Nothing`).
4. **Result:** Shows planned vs. actual duration, your self-reported outcome with kind non-judgmental feedback, Focus Coins earned, and your updated **Focus Quest daily streak**.

### Honest Positioning
- The distraction story is a **simulation**, not a prediction of real-world productivity.
- Real Focus Quests are **self-reported**: Scroll Trap cannot verify what happened away from the screen.
- The app makes **no clinical claims** and guarantees no habit outcome.

---

## Progression, Rewards, Streaks & Shop

Inspired by DailyQuest, Scroll Trap uses a single browser-local wallet (`scroll_trap_progress_v1`, schema **version 2**). No real money, ads, subscriptions, or payments exist.

### Focus Quest Reward Policy
| Event | Focus Coins | Notes |
|---|---:|---|
| Finish a timed Focus Quest + honest check-in | `+20` | Awarded even if you answer *"Not yet"* |
| Report *"I made some progress"* | `+5` bonus | Optional honest self-report bonus |
| Report *"Yes, I completed it"* | `+10` bonus | Optional honest self-report bonus |
| End session early | `0` | Recorded honestly without completion reward or streak increment |

Each quest session ID is stored in `awardedQuestIds` and rewarded **at most once** (safe against reloads or duplicate clicks).

### Focus Quest Daily Streak
- Counts **at most 1** eligible finished timed Focus Quest per local calendar date.
- Multiple sessions on the same day never inflate the streak.
- If a date is missed, the next finished quest shows a supportive restart message (*"Welcome back—missed days happen. Today starts a fresh streak."*).
- Separate from legacy classic simulation streaks preserved during migration.

### Achievements & Cosmetics
- **Focus Quest achievements:**
  - *First Focus Quest* (`+30` coins) — finish 1 timed quest and check in honestly.
  - *Three Focus Days* (`+75` coins) — finish Focus Quests on 3 consecutive local dates.
  - *Five Honest Check-ins* (`+60` coins) — submit 5 self-reported check-ins.
- **Cosmetic Shop:** Spend earned Focus Coins on desk colors, desk plant, alert/Feed border colors, room lighting, and floating dust/starlight effects. Cosmetics never affect task functionality or override the real task focus.

---

## Data Storage, Migration & Known Limitations

- **Storage keys (`localStorage`):**
  - `scroll_trap_progress_v1` (`version: 2`) — Focus Coins, `questStreak`, `questLastDay`, `totalQuests`, `honestCheckIns`, `awardedQuestIds`, recent `questHistory`, `owned`/`equipped` cosmetics, and preserved legacy simulation stats/badges.
  - `scroll_trap_active_quest_v1` — timestamp-based active/paused Focus Quest so refresh or backgrounding resumes accurately.
  - `scroll_trap_intro_seen_v1` — remembers skipping/completing the 3-step *How it works* intro.
  - `scroll_trap_muted_v1` — audio mute toggle.
  - `scroll_trap_motion_v1` — reduced motion preference.
- **v1 → v2 Migration:** Existing `version: 1` saves automatically migrate to `version: 2`, preserving `coins`, `owned`, `equipped`, `unlocked` legacy badges, and legacy run counters. The new `questStreak` starts cleanly at `0` so legacy simulation runs do not inflate real-world quest streaks.
- **Error Handling & Clock Safety:** Missing, corrupted, or blocked `localStorage` falls back safely in memory without crashing. Backwards device clock jumps freeze elapsed delta instead of creating negative time and show a soft warning.
- **Multi-Tab Note:** A `storage` listener syncs updates across tabs, though running two active countdown tabs simultaneously can race last-write wins on `localStorage`.
- **Notifications:** The app never requests browser notification permission automatically; the core Focus Quest works with zero permissions.
- **Legacy Engine Files:** `src/game/reducer.ts`, `src/game/simulation.ts`, and `scripts/verify-bots.ts` remain in the repo as the original simulation engine (using a deterministic rule-based bot) and still pass checks.

---

## AI-Assisted Development vs. In-Game AI

- **In-game AI:** **None.** The story, Feed cards, reward rules, Focus Quest timer, and legacy comparison bot (`src/game/simulation.ts`) are 100% deterministic rule-based code—no LLMs, no external APIs, and no secret keys.
- **Hackathon rules check:** No external hackathon rules document exists in this repository, so whether an AI mode is required externally could not be confirmed from repo files.
- **AI-assisted development:** Built with help from AI coding assistants (Antigravity and Codex) for scaffolding, TypeScript/React implementation, procedural Web Audio synthesis, verification scripts, and documentation drafts.

---

## Tech Stack

- React 18, TypeScript (`strict`), Vite 6 (with `@rollup/wasm-node@4.71.1` override for Windows Application Control)
- Tailwind CSS 3, Lucide React
- Web Audio API (procedural, zero external audio assets)
- Self-hosted Fontsource fonts (`Lilita One`, `Nunito Variable`) & local WebP room art (`public/desk.webp`)
- Postbuild offline service worker (`scripts/offline.mjs` → `dist/sw.js`)

---

- **3D Responsive UI & Parallax Room:** Rebuilt CSS layering (removing conflicting unlayered selectors and fixed `overflow: hidden` clipping) with mouse-driven 3D room parallax, subtle perspective `TiltCard` glass panels, tactile 3D extruded buttons, 3D depth ghost cards inside the Feed, and full `prefers-reduced-motion` support.
- **Real-Time Browser Activity Tracker (`scroll_trap_activity_v1`):** Live ticking local counters (`Focused`, `In Feed`, `Tab Away`, `Idle`), multi-segment activity bar, tab-switch and Feed-visit counts, and a recent event log viewable from the Landing pill or **Activity** dialog. Measures **only** browser tab visibility and in-app Feed/interaction state—it cannot see other apps or off-screen work.

### Local Setup, Build & Verification

```bash
npm ci                     # Install locked dependencies
npm run dev                # Start local dev server (http://localhost:5173/)
npm run verify:tracker     # Test real-time activity tracker, Feed/Away/Idle transitions & rollover
npm run verify:story-quest # Test Story choices, 4x Feed reveal, Quest validation & timestamp timer
npm run verify:progress    # Test v1->v2 migration, quest rewards, idempotency, streaks & storage safety
npm run verify:bots        # Legacy deterministic simulation bot & reducer assertions
npm run build              # Type-check (tsc -b), build dist/, and generate offline sw.js
npm run preview            # Preview production build locally
```

---

## Deploying to Vercel

No environment variables or backend changes are required.

1. Push your chosen commit to GitHub.
2. In Vercel, click **Add New → Project** and import the repository.
3. Framework Preset: **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Click **Deploy** (or run `npx vercel --prod`).
5. Ensure the host serves `dist/` over HTTPS at the origin root so `sw.js` registers cleanly.

---

## Hackathon Submission Materials

### Devpost "About the project" (ready to paste)
> **Scroll Trap: Escape the Feed** turns my real struggle with doomscrolling into a two-part browser experience: first a short, 30–45 second simulated story where opening a tempting notification hides the clock and accelerates time 4×, then a calm, self-reported **Real Focus Quest** (2, 5, 10, or 15 minutes) where players pick their own task, write one tiny first step, put their phone away, and check in honestly afterward. A versioned DailyQuest-inspired progression system rewards honest check-ins with Focus Coins for cozy room cosmetics and tracks a daily Focus Quest streak—with zero logins, no ads, no fake AI, and clear honesty about what is simulated versus self-reported.

### 60–90 Second Demo Script
| Time | Shot |
|---|---|
| 0–10 s | Landing screen: show `Play the Story` and `Start a Focus Quest`, compact Progress/Shop/Help/Settings bar. Click `Play the Story` and show the 3-step `How it works` intro. |
| 10–30 s | Story (`Internship assignment`): show clock + deadline, dismiss a video clip, read Maya’s important message, then tap `Open Feed` on a distracting alert. |
| 30–45 s | Swipe colorful Feed cards (show clock disappeared), hold `Put it down` for `1.5 s`, let the silent time-loss reveal land. |
| 45–55 s | Story ending: show simulated time lost and deadline outcome, then click `Start a Real Focus Quest`. |
| 55–75 s | Enter a real task + tiny first step, pick `2m`, show the calm active countdown screen, pause/resume, then show the Honest Check-In screen and Result receipt. |
| 75–90 s | Open Progress/Achievements (`First Focus Quest`, Focus Quest Streak) and the cosmetic Shop to close. |

### Recommended Screenshots
1. Landing screen (desktop + `360×640` mobile)
2. Short Story notification choice card (showing `Read Message` / `Dismiss` / `Open Feed`)
3. Fullscreen Feed card + silent Reveal screen
4. Real Focus Quest setup & calm active countdown
5. Honest Check-In & Quest Result receipt
6. Progress / Achievements & Cosmetic Shop dialogs

*(Existing images in `docs/` were captured before this redesign and should be refreshed before final submission.)*

### Pre-Submission Test Checklist
- [ ] Desktop & `360×640` mobile layout: zero clipped buttons or accidental overflow.
- [ ] Story path opening the Feed (check clock hidden, 4× timer, Reveal, ending).
- [ ] Story path avoiding the Feed completely (never forced into Feed, positive ending).
- [ ] Focus Quest validation (empty/whitespace rejected, valid task starts `2m` timer).
- [ ] Pause, resume, reload mid-session, and tab backgrounding during countdown.
- [ ] End session early confirmation and separate non-rewarded honest outcome.
- [ ] Check-in with *"Not yet"* still awards `+20` participation coins; reloading never double-awards.
- [ ] Reduced motion toggle & keyboard Tab/Enter navigation.
- [ ] Refresh `docs/` screenshots and replace Devpost URL/video placeholders.

---

## Future Ideas (Not Yet Implemented)

- Optional user-triggered browser notifications when a Focus Quest timer ends.
- Shareable summary card export (PNG) for completed Focus Quest streaks.
- Custom multi-step quest breakdown and optional history export (JSON/CSV).
- Real human playtesting across students to refine default story pacing and copy.

---

## Credits & Artwork

All copy, story scenarios, Feed cards, progression logic, and procedural Web Audio effects are original to Scroll Trap. Room artwork (`public/desk.webp`) was generated for this project (see `docs/art.md`). Fonts (`Lilita One`, `Nunito Variable`) are distributed via Fontsource under the SIL Open Font License (see `public/licenses.txt`).
