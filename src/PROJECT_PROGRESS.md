# PROJECT_PROGRESS.md

## Project

Poker All-In Pre-Flop Simulator

React + TypeScript + Vite

---

# Current Status

Project is fully functional.

Main purpose:

* Simulate Texas Hold'em All-In situations
* Compare Hero vs All-In Players vs Random Players
* Run multiple simulations
* Show Equity / Win Count / Tie Count
* Replay individual runs
* Export CSV

---

# Core Features Completed

## Simulation Engine

Files:

* simulator.ts
* evaluator.ts
* deck.ts

Implemented:

* 52-card deck generation
* Shuffle
* Burn cards
* Flop
* Turn
* River
* Hand evaluation
* Tie handling
* Multiple winners
* Equity calculation

---

## Board Lock

Implemented:

* Lock Flop
* Lock Turn
* Lock River

Supports:

* Pre-Flop
* Flop Locked
* Turn Locked
* River Locked

Deck correctly removes locked cards.

---

## Card Picker

Implemented.

User can click card slots and choose cards visually.

No need to type card codes manually anymore.

Card Picker is considered DONE.

Do NOT redesign unless requested.

---

## Run Modes

Implemented:

### Fast Mode

Runs all simulations instantly.

Used for:

* Large sample sizes
* Equity calculations

### Replay Mode

Runs one simulation at a time.

Used for:

* Visual replay
* Educational mode

---

## Replay Controls

Implemented:

### Stop

Can stop replay mid-run.

### Resume

Continue from stopped position.

Example:

Target = 1000 runs

Stopped at 423

Resume continues from 424 -> 1000

### Cancel

Discard current replay progress.

Reset back to idle state.

---

## Replay Speed

Implemented.

Examples:

* 0.5 sec
* 1 sec
* 2 sec

Uses:

replaySpeedRef

instead of stale React state.

---

## Run History

Implemented.

Can click previous runs.

Shows:

* Board
* Winners
* Cards

---

## Latest Run Viewer

Implemented.

Can switch between:

* Pre-Flop
* Flop
* Turn
* River
* Show All

Uses:

selectedStreet

States:

showFlop
showTurn
showRiver

liveShowFlop
liveShowTurn
liveShowRiver

---

## Burn Card Reveal

Implemented.

Replay now reveals:

Burn -> Flop

Burn -> Turn

Burn -> River

instead of showing board instantly.

---

## Replay Animation

Implemented.

Replay gradually reveals:

1. Burn Flop
2. Flop
3. Burn Turn
4. Turn
5. Burn River
6. River
7. Result

Result appears last.

---

## Board Layout Improvement

Implemented.

Added placeholder slots.

Purpose:

Prevent cards from shifting position during reveal animation.

CSS classes:

.board-card-placeholders
.board-card-slot

---

## CSV Export

Implemented.

Includes:

* Summary
* Run Details

CSV Injection protection added.

Cells beginning with:

=
+
-

@

are prefixed with apostrophe.

---

# Known Issues

## Win Count Confusion

Current behavior:

If Hero and Player1 tie:

Hero +1

Player1 +1

Therefore:

Win counts can exceed total runs.

Example:

1000 runs

Hero 727 wins

Player1 721 wins

Player2 260 wins

Total > 1000

This is technically correct because ties count as wins.

No action required currently.

Potential future enhancement:

Show

* Solo Wins
* Tie Wins
* Total Wins

separately.

---

# Current UI State

Replay area:

Top:

Board Reveal

Middle:

Result

Right:

Deck Count

Bottom:

Random Players

Looks acceptable.

No redesign needed currently.

---

# Next Priority Tasks

## 1. Winner Glow Highlight

NEXT TASK

Add visual highlight to winners.

Examples:

Hero wins:

* Hero card panel glows green

Player1 wins:

* Player1 card panel glows green

Tie:

* Multiple players glow

Possible CSS:

winner-glow

box-shadow:
0 0 12px #00ff88

or stronger.

This is the next feature to build.

---

## 2. Replay Animation For Player Hole Cards

Future.

Current replay:

Board reveals gradually.

Future idea:

Deal cards like real poker:

Hero cards

↓

All-In players

↓

Random players

↓

Burn

↓

Flop

↓

Burn

↓

Turn

↓

Burn

↓

River

This would make replay feel like a live poker table.

Not implemented.

---

## 3. Hand Strength Panel

Future.

Show:

Hero Hand Strength

Examples:

* Pair
* Two Pair
* Set
* Straight
* Flush

During replay.

---

## 4. Equity Graph

Future.

Chart showing equity progression.

Optional.

---

## 5. Tournament Mode

Future.

Run many hands continuously.

Track:

* Stack sizes
* Eliminations
* Chip EV

Not started.

---

# Important Notes For Future Chat

User will likely upload:

* Full ZIP project

Important files:

src/App.tsx
src/App.css
src/poker/simulator.ts
src/poker/evaluator.ts
src/poker/deck.ts
src/components/PlayingCard.tsx

Current work stopped at:

NEXT TASK = Winner Glow Highlight

Do not re-implement Card Picker.

Do not redesign Board Lock section.

Replay system already works.

Continue from Winner Glow feature.
