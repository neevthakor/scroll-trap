Scroll Trap: Escape the Feed turns my real struggle with doomscrolling and procrastination into a two-part experience: a short simulated distraction story followed by a real, self-reported Focus Quest with DailyQuest-inspired progression.

## About the project

Most productivity games ask players to hold a button until an imaginary task finishes—which feels good on screen without helping them start their actual work. **Scroll Trap** connects the simulation directly to real action:

1. **Short Distraction Story (~30–45 s, simulated):** Pick *Internship assignment*, *Exam prep*, or *Coding task*. Four notifications arrive with choice-driven responses (`Open Feed`, `Dismiss`, or `Read Message` on important updates). Opening the Feed hides the clock and accelerates simulated time **4× faster** until you hold *Put it down* for 1.5 s and see the silent time-loss reveal.
2. **Real Focus Quest (self-reported, no login):** Enter your own task, one tiny first step, and pick 2, 5, 10, or 15 minutes. A calm, timestamp-based countdown runs reliably even across tab backgrounding or page refresh. When it ends, submit an honest self-reported check-in (*Yes, I completed it*, *I made some progress*, or *Not yet*) and optionally note what distracted you.
3. **DailyQuest-Inspired Progression:** A single versioned `localStorage` wallet (`v2`, safely migrating existing `v1` coins, cosmetics, and legacy badges) rewards timed quests and honest check-ins—even *"Not yet"*—at most once per session, tracks a separate daily Focus Quest streak (one eligible quest per local calendar date), and unlocks cozy room cosmetics with zero real money, ads, or payments.

## Honest positioning

- The story challenge is a **simulation**, not a prediction of real productivity.
- Real Focus Quests are **self-reported**—the app cannot verify what happens off-screen.
- There is **no in-game AI** (no LLM, API calls, or fake AI responses). AI coding assistants (Antigravity and Codex) were used for development, architecture, tests, and documentation drafts.

## Demo Script (60–90 s)

- **0–10 s:** Landing screen (`Play the Story`, `Start a Focus Quest`) and 3-step *How it works* intro.
- **10–30 s:** Pick *Internship assignment*, dismiss a video, read Maya's message, then open the Feed on a distracting ping.
- **30–45 s:** Swipe cards with hidden clock, hold *Put it down* (1.5 s), watch the silent time-loss reveal.
- **45–55 s:** Story summary → click *Start a Real Focus Quest*.
- **55–75 s:** Create a 2-minute quest with a tiny first step, show pause/resume on the calm timer, submit an honest check-in, view the reward receipt.
- **75–90 s:** Open Progress/Achievements (*First Focus Quest*, Focus Quest streak) and the cosmetic Shop.

## Technologies

React 18, TypeScript, Vite 6 (`@rollup/wasm-node` override for Windows Application Control), Tailwind CSS 3, Lucide React, Web Audio API, Fontsource fonts, local WebP desk art, service worker offline cache.

## Links

- Live Demo: `[ADD LIVE VERCEL URL]`
- Source Code: https://github.com/neevthakor/scroll-trap
- Demo Video: `[ADD VIDEO URL]`
