# Inu Rescue
Original single-screen Inu platform rescue: a Shiba Inu frees caged pups from a roaming grumpy cat across four stages, then reaches the rescue van.
- Stages: TREEHOUSE CLIMB (vertical branches, yarn balls that bounce and split), ROOFTOP CHASE (jump the gaps between roofs, falling dog-food tins with shadow warnings),
  DELIVERY RUN (ride moving delivery-van roofs, tins + yarn), DOG PARK finale (swinging ropes over a pond, open all 3 kennels, fleas). The cat hops between perches.
- Each stage: free the caged pup mid-stage (+1000), then the van unlocks; the park has no exit, just three kennels. Vanilla JS + canvas, no build step.
- Play: open `index.html` via any static server (`npm run serve`). `?stage=N` starts at stage N (1-4).
- Controls: Arrows/WASD move & climb, Space/Z jump, P/Esc pause, M mute, Enter start. Touch pad on phones.
- Tests: `npm test` (headless engine). Proof: `npm run proof` (Playwright, saves proof/rescue-*.png).
- Leaderboard model: `src/leaderboard.js` (ranked by stage, stage progress %, then fastest time; top 10 in localStorage key `inu-rescue.leaderboard.v2`).
- Stage-1 tutorial (Phase 1): new players get five short tips on stage 1 (walk, climb, jump, free the pup, reach the van) with a bobbing arrow, worded for the joystick / arrow buttons / keyboard / controller in use. Logic is observe-only in `src/tutorial.js` (no engine, scoring or economy changes). Shown only when the device has no runs or Bones yet; SKIP TIPS or clearing stage 1 stores `{"v":1,"done":true}` under `inu-rescue.tutorial`. `?tutorial=1` replays, `?tutorial=0` disables. Tests: `tests/tutorial.test.mjs`, `scripts/tutorial.mjs`, screenshots `scripts/tutorial-shots.mjs`.
- World map + stage select + stars (Phase 2): START opens a world map. CLASSIC RUN is the original ranked looping run (leaderboard, prize board and Bones exactly as before). Stage nodes 1-4 (the Neighbourhood: Treehouse Climb, Rooftop Chase, Delivery Run, Dog Park) are STAGE PLAY: one stage, back to the map on clear or out of lives, never ranked or posted, no Bones. Boardwalk and Night Market are locked "coming" tabs (plan: 3 worlds). 3 cosmetic stars per stage: ALL PUPS (the clear), NO HITS (no life lost on the stage), TIME (under par: 30s / 40s / 60s / 35s). Clears in either mode earn stars and open the next stage. Saved under the new key `inu-rescue.progress` (`{"v":1,unlocked,stars,best,clears}`, src/progress.js); old keys are only read, and stages reached in old leaderboard runs open automatically. Nav: joystick / arrows / keyboard / controller (A go, B back) or tap a node twice; Esc / PAUSE / < TITLE goes back. `?stage=N` still starts a classic run directly (old deep link). Tests: `tests/progress.test.mjs`, `scripts/worldmap.mjs`, shots `scripts/phase2-shots.mjs`.


## World 2: Boardwalk (Phase 2)
- Four new stage-play stages on the world map's second tab, which opens after clearing DOG PARK: BOARDWALK, PIER PILINGS, FERRY HOP (boat movers) and the boss ADMIRAL HISS. Pars are 40/40/70/45s, with the same 3 stars as World 1.
- Boss: Admiral Hiss is the grumpy cat in a navy bicorne. Walk onto the 3 harbour bells to soak him. Each bell takes 1 HP, stuns him for 1.6s and clears his throws, and each phase throws faster (yarn, then yarn+tins). A red "!" over him warns before a throw.
- **Classic Run stays World 1 only** (`CLASSIC_STAGES = 4`) so leaderboard/prize-board stage numbers mean exactly what they did before. World 2 is unranked stage play with no Bones.
- Saves: `inu-rescue.progress` stays v1. Old 4-stage saves are padded to 8 slots with nothing lost.
- Tests: `tests/world2.test.mjs` (bot clears, boss, classic wrap, migration), `scripts/worldmap.mjs` (World 2 unlock/tabs/boss), `scripts/world2-shots.mjs` (screenshots).

## World 3: Night Market (Phase 2)
- Third map tab, which opens after beating ADMIRAL HISS. Stages: LANTERN ROW, AWNING HOP, CRATE STACKS and the boss BARON SNATCHPAW. It's a night market of stall counters, striped awnings, crate stacks and lantern lines. The layouts are mirror-image remixes of proven Boardwalk and Rooftop routes, with faster throws. Pars are 40/40/40/45s.
- Boss: Baron Snatchpaw is an original stall-raiding cat in a tall purple top hat, monocle and cape. Strike the 3 market gongs, one glowing at a time. Each gong takes 1 HP and stuns him ("RATTLED!"). He throws tins from phase 1 and gets quicker each phase (2.2s, then 1.75s, then 1.4s). A red "!" warns before every throw.
- Unranked stage play: stars only, no Bones. Classic Run still loops World 1 only. Saves stay v1 and pad to 12 slots.
- Tests: `tests/world3.test.mjs`, World 3 checks in `scripts/worldmap.mjs`, screenshots via `scripts/world3-shots.mjs`.
