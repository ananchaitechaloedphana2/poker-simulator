# PROJECT_PROGRESS.md

## Project

Poker All-In Pre-Flop Simulator

## Tech Stack

* React
* TypeScript
* Vite
* Custom Poker Engine
* CSV Export

---

# Current Status

## Completed Features

### Core Simulator

* Hero Hand
* Multiple Players
* Configurable Player Count
* Configurable All-In Player Count
* Run Simulation
* Monte Carlo Simulation

### Statistics

* Total Runs
* Winner Count
* Equity %
* Tie Count
* Max Win Streak
* Run History

### Export

* Export CSV
* Summary Section
* Equity Section
* Max Win Streak Section
* Detailed Run Results

### Card System

* Custom Playing Card Component
* Color by Suit

Spade = Black

Heart = Red

Diamond = Blue

Club = Green

### Card Picker

Implemented Modal Card Picker

Features:

* Select Card
* Disable Used Cards
* Clear Slot
* Prevent Duplicate Cards

### Board Lock

Implemented:

* Flop Lock
* Turn Lock
* River Lock

Supports:

* Partial Flop
* Full Flop
* Turn Only
* River Only

### Burn Cards

Implemented realistic poker burn cards:

Burn 1 -> Flop

Burn 1 -> Turn

Burn 1 -> River

Displayed in Latest Run

### Random Players

Show all random players hole cards

Displayed below Latest Run

Cards are disabled style

### Remaining Deck Viewer

Implemented

Button:

View Remaining Deck

Modal displays:

* Remaining cards
* Sorted like Card Picker

Order:

Spade A-K-Q-J-T-9...2

Heart A-K-Q-J-T-9...2

Diamond A-K-Q-J-T-9...2

Club A-K-Q-J-T-9...2

### Latest Run Improvements

Implemented:

* Burn cards visible
* Board layout closer to real poker table
* Winner highlighted
* WIN = Green
* LOSE = Red
* Deck Count panel
* Remaining Deck modal

---

# Current UI Layout

Latest Run contains:

Left:

* All-In Hands

Center:

* Board
* Burn Flop
* Flop
* Burn Turn
* Turn
* Burn River
* River

Below Board:

* Result
* Deck Count

Bottom:

* Random Players

---

# Known Issues

None critical.

Current build is working.

---

# Next Development Phase

## Phase 3.1

Run History Visual Upgrade

Current:

Run #100
Board: 9s 4h 6h 3s 7c

Target:

Display actual card components instead of plain text.

Example:

Run #100

[9♠] [4♥] [6♥] [3♠] [7♣]

Winner: Hero

---

## Phase 3.2

History Replay

Click Run History item

Load selected run into Latest Run panel

Behavior:

Latest Run becomes selected historical hand

Similar to PokerTracker / HoldemManager

---

## Phase 3.3

Replay Mode

Add:

Run Mode

* Fast
* Replay

Replay Speed

* 0.5 sec
* 1 sec
* 2 sec
* 5 sec

Controls

* Start
* Pause
* Stop

Purpose:

Watch every hand sequentially.

Useful for video recording.

---

# Future Roadmap

## Poker Analysis

### Hand Strength Detail

Current:

Two Pair

Target:

Two Pair (Aces and Queens)

Examples:

Straight (5 to 9)

Full House (Aces full of Kings)

### Equity Table

Display equity for every player

Example:

Hero 35.2%

Player 1 18.4%

Player 2 22.1%

Player 3 24.3%

### Equity Chart

Visual chart

Bar chart

Pie chart

Optional

---

## Save / Load

Save Setup

Load Setup

Store:

* Hero cards
* Player cards
* Board locks

JSON format

---

## Reports

PDF Report Export

Include:

* Summary
* Equity
* Board
* Burn Cards
* Winner
* Statistics

---

## EV Calculator

Future advanced feature

Inputs:

* Pot Size
* Call Amount

Outputs:

* Required Equity
* EV
* +EV / -EV

---

# Important Notes For Next Chat

User wants:

1. Real poker feeling

* Burn cards visible
* Real board layout
* Replay hands

2. Good UI for YouTube recording

* Clean layout
* Visual cards
* Animated replay later

3. CSV export must remain text format

Do NOT export card images.

4. Run History should become card-based UI before Replay Mode implementation.

This is the next task to start with.
