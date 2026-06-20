# Poker Simulator Progress

## Completed
- Deck 52 cards
- Shuffle
- Hero vs All-In Players
- Random Players
- Hand Evaluator
- Pair
- Two Pair
- Trips
- Straight
- Flush
- Full House
- Win/Tie Detection
- Multi Winner Support
- Monte Carlo Simulation
- Equity
- Max Win Streak
- Run History
- CSV Export
- Dashboard UI

## Next Features
- Real Card UI (52 cards selector)
- Card Images
- Export Summary + Detail
- Flop/Turn/River Lock
- Post Flop Simulation
- Replay Mode
- Video Rendering
- Hand Distribution Report
- EV Calculator

## Current Files
- src/poker/deck.ts
- src/poker/evaluator.ts
- src/poker/simulator.ts
- src/App.tsx
- src/App.css

## Current SummaryResult

type SummaryResult = {
  totalRuns: number
  winCounts: Record<string, number>
  tieCount: number
  maxWinStreaks: Record<string, number>
  latestResult: SimulationResult
  allResults: SimulationResult[]
}