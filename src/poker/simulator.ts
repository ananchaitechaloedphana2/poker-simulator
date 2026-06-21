import type { Card } from './deck'
import { createDeck, shuffleDeck } from './deck'
import { compareHands, evaluateSeven, type EvaluatedHand } from './evaluator'
export type RandomPlayer = {
  name: string
  cards: Card[]
}
export type AllInPlayer = {
  name: string
  cards: Card[]
}
export type SimulationResult = {
  hero: Card[]
  allInPlayers: AllInPlayer[]
  randomPlayers: RandomPlayer[]
  burnCards: Card[]
  flop: Card[]
  turn: Card[]
  river: Card[]
  board: Card[]
  deckCounts: {
    afterLockedCards: number
    afterRandomPlayers: number
    afterBurnBeforeFlop: number
    afterFlop: number
    afterBurnBeforeTurn: number
    afterTurn: number
    afterBurnBeforeRiver: number
    afterRiver: number
  }
  heroHand: EvaluatedHand
  playerResults: PlayerResult[]
  winners: string[]
  remainingDeck: Card[]
}

export type PlayerResult = {
  name: string
  cards: Card[]
  hand: EvaluatedHand
  status: 'WIN' | 'LOSE' | 'TIE'
}

export type SummaryResult = {
  totalRuns: number
  winCounts: Record<string, number>
  equityScores: Record<string, number>
  tieCount: number
  maxWinStreaks: Record<string, number>
  latestResult: SimulationResult
  allResults: SimulationResult[]
}

export type LockedBoard = {
  flop1?: string
  flop2?: string
  flop3?: string
  turn?: string
  river?: string
}

const validRanks = ['2', '3', '4', '5', '6', '7', '8', '9', 't', 'j', 'q', 'k', 'a']
const validSuits = ['s', 'h', 'd', 'c']

function parseCard(code: string): Card {
  const cleanCode = code.trim().toLowerCase()

  if (cleanCode.length !== 2) {
    throw new Error(`รูปแบบไพ่ไม่ถูกต้อง: ${code}`)
  }

  const rank = cleanCode[0] as Card['rank']
  const suit = cleanCode[1] as Card['suit']

  if (!validRanks.includes(rank) || !validSuits.includes(suit)) {
    throw new Error(`ไม่พบไพ่ใบนี้ในสำรับ: ${code}`)
  }

  return {
    rank,
    suit,
    code: `${rank.toUpperCase()}${suit}`,
  }
}

function validateDuplicateCards(cards: Card[]) {
  const codes = cards.map((card) => card.code)
  const uniqueCodes = new Set(codes)

  if (codes.length !== uniqueCodes.size) {
    throw new Error('มีไพ่ซ้ำกัน กรุณาตรวจสอบไพ่ Hero / Player')
  }
}

export function runOneSimulation(
  numberOfPlayers: number,
  heroCard1: string,
  heroCard2: string,
  playerHands: { card1: string; card2: string }[],
  lockedBoard: {
    flop1?: string
    flop2?: string
    flop3?: string
    turn?: string
    river?: string
  } = {}
): SimulationResult {
  if (numberOfPlayers < 2 || numberOfPlayers > 9) {
    throw new Error('จำนวนผู้เล่นต้องอยู่ระหว่าง 2-9 คน')
  }

  const hero = [parseCard(heroCard1), parseCard(heroCard2)]

  const allInPlayers = playerHands.map((player, index) => ({
    name: `Player ${index + 1}`,
    cards: [parseCard(player.card1), parseCard(player.card2)],
  }))

  const lockedBoardCards = [
    lockedBoard.flop1,
    lockedBoard.flop2,
    lockedBoard.flop3,
    lockedBoard.turn,
    lockedBoard.river,
  ]
    .filter((card): card is string => Boolean(card?.trim()))
    .map(parseCard)

  const lockedCards = [
    ...hero,
    ...allInPlayers.flatMap((player) => player.cards),
    ...lockedBoardCards,
  ]

  validateDuplicateCards(lockedCards)

  const lockedCodes = new Set(lockedCards.map((card) => card.code))

  let deck = createDeck().filter((card) => !lockedCodes.has(card.code))
  deck = shuffleDeck(deck)

  const afterLockedCards = deck.length

  const randomPlayers: RandomPlayer[] = []
  const randomPlayerCount = numberOfPlayers - 1 - allInPlayers.length

  for (let i = 0; i < randomPlayerCount; i++) {
    randomPlayers.push({
      name: `Player ${allInPlayers.length + i + 1}`,
      cards: [deck.shift()!, deck.shift()!],
    })
  }

  const afterRandomPlayers = deck.length

  const burnCards: Card[] = []

  burnCards.push(deck.shift()!)
  const afterBurnBeforeFlop = deck.length

  const flop = [
    lockedBoard.flop1?.trim() ? parseCard(lockedBoard.flop1) : deck.shift()!,
    lockedBoard.flop2?.trim() ? parseCard(lockedBoard.flop2) : deck.shift()!,
    lockedBoard.flop3?.trim() ? parseCard(lockedBoard.flop3) : deck.shift()!,
  ]
  const afterFlop = deck.length

  burnCards.push(deck.shift()!)
  const afterBurnBeforeTurn = deck.length

  const turn = [
    lockedBoard.turn?.trim() ? parseCard(lockedBoard.turn) : deck.shift()!,
  ]
  const afterTurn = deck.length

  burnCards.push(deck.shift()!)
  const afterBurnBeforeRiver = deck.length

  const river = [
    lockedBoard.river?.trim() ? parseCard(lockedBoard.river) : deck.shift()!,
  ]
  const afterRiver = deck.length

  const board = [...flop, ...turn, ...river]

  const heroHand = evaluateSeven([...hero, ...board])

  const playerResultsWithoutStatus = allInPlayers.map((player) => ({
    name: player.name,
    cards: player.cards,
    hand: evaluateSeven([...player.cards, ...board]),
  }))

  const allContestants = [
    {
      name: 'Hero',
      cards: hero,
      hand: heroHand,
    },
    ...playerResultsWithoutStatus,
  ]

  const bestHand = allContestants.reduce((best, current) => {
    return compareHands(current.hand, best.hand) > 0 ? current : best
  })

  const winners = allContestants
    .filter((player) => compareHands(player.hand, bestHand.hand) === 0)
    .map((player) => player.name)

  const playerResults: PlayerResult[] = playerResultsWithoutStatus.map((player) => ({
    ...player,
    status: winners.includes(player.name) ? 'WIN' : 'LOSE',
  }))
  return {
    hero,
    allInPlayers,
    randomPlayers,
    burnCards,
    flop,
    turn,
    river,
    board,
    heroHand,
    playerResults,
    winners,
    deckCounts: {
      afterLockedCards,
      afterRandomPlayers,
      afterBurnBeforeFlop,
      afterFlop,
      afterBurnBeforeTurn,
      afterTurn,
      afterBurnBeforeRiver,
      afterRiver,
    },
    remainingDeck: deck,
  }


}

export function runManySimulations(
  runCount: number,
  numberOfPlayers: number,
  heroCard1: string,
  heroCard2: string,
  playerHands: { card1: string; card2: string }[],
  lockedBoard: LockedBoard = {}
): SummaryResult {
  if (runCount < 1 || runCount > 10000) {
    throw new Error('จำนวนรันต้องอยู่ระหว่าง 1-1000 ครั้ง')
  }

  const winCounts: Record<string, number> = {
    Hero: 0,
  }

  const equityScores: Record<string, number> = {
    Hero: 0,
  }

  playerHands.forEach((_, index) => {
    const name = `Player ${index + 1}`
    winCounts[name] = 0
    equityScores[name] = 0
  })

  const currentWinStreaks: Record<string, number> = {}
  const maxWinStreaks: Record<string, number> = {}

  Object.keys(winCounts).forEach((name) => {
    currentWinStreaks[name] = 0
    maxWinStreaks[name] = 0
  })

  let tieCount = 0
  let latestResult: SimulationResult
  const allResults: SimulationResult[] = []
  for (let i = 0; i < runCount; i++) {
    const result = runOneSimulation(
      numberOfPlayers,
      heroCard1,
      heroCard2,
      playerHands,
      lockedBoard
    )

    latestResult = result
    allResults.push(result)
    if (result.winners.length > 1) {
      tieCount++
    }

    const equityShare = 1 / result.winners.length

    result.winners.forEach((winner) => {
      winCounts[winner] = (winCounts[winner] || 0) + 1
      equityScores[winner] = (equityScores[winner] || 0) + equityShare
    })

    Object.keys(winCounts).forEach((name) => {
      if (result.winners.length === 1 && result.winners[0] === name) {
        currentWinStreaks[name]++
        maxWinStreaks[name] = Math.max(
          maxWinStreaks[name],
          currentWinStreaks[name]
        )
      } else {
        currentWinStreaks[name] = 0
      }
    })
  }

  return {
    totalRuns: runCount,
    winCounts,
    equityScores,
    tieCount,
    maxWinStreaks,
    latestResult: latestResult!,
    allResults,
  }
}