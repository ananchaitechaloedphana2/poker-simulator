import type { Card } from './deck'

const rankValue: Record<string, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7,
  '8': 8, '9': 9, t: 10, j: 11, q: 12, k: 13, a: 14,
}

export type EvaluatedHand = {
  name: string
  score: number[]
  bestCards: Card[]
}

function combinations(cards: Card[], size: number): Card[][] {
  if (size === 0) return [[]]
  if (cards.length === 0) return []

  const [first, ...rest] = cards

  return [
    ...combinations(rest, size - 1).map((combo) => [first, ...combo]),
    ...combinations(rest, size),
  ]
}

function evaluateFive(cards: Card[]): EvaluatedHand {
  const values = cards.map((c) => rankValue[c.rank]).sort((a, b) => b - a)
  const suits = cards.map((c) => c.suit)
  const isFlush = suits.every((s) => s === suits[0])

  const uniqueValues = [...new Set(values)]
  const wheelStraight = [14, 5, 4, 3, 2].every((v) => uniqueValues.includes(v))
  const normalStraight =
    uniqueValues.length === 5 && uniqueValues[0] - uniqueValues[4] === 4

  const isStraight = wheelStraight || normalStraight
  const straightHigh = wheelStraight ? 5 : uniqueValues[0]

  const counts = values.reduce<Record<number, number>>((acc, v) => {
    acc[v] = (acc[v] || 0) + 1
    return acc
  }, {})

  const groups = Object.entries(counts)
    .map(([value, count]) => ({ value: Number(value), count }))
    .sort((a, b) => b.count - a.count || b.value - a.value)

  if (isStraight && isFlush) {
    return { name: straightHigh === 14 ? 'Royal Flush' : 'Straight Flush', score: [8, straightHigh], bestCards: cards }
  }

  if (groups[0].count === 4) {
    return { name: 'Four of a Kind', score: [7, groups[0].value, groups[1].value], bestCards: cards }
  }

  if (groups[0].count === 3 && groups[1].count === 2) {
    return { name: 'Full House', score: [6, groups[0].value, groups[1].value], bestCards: cards }
  }

  if (isFlush) {
    return { name: 'Flush', score: [5, ...values], bestCards: cards }
  }

  if (isStraight) {
    return { name: 'Straight', score: [4, straightHigh], bestCards: cards }
  }

  if (groups[0].count === 3) {
    return {
      name: 'Three of a Kind',
      score: [3, groups[0].value, ...groups.slice(1).map((g) => g.value)],
      bestCards: cards,
    }
  }

  if (groups[0].count === 2 && groups[1].count === 2) {
    return {
      name: 'Two Pair',
      score: [2, groups[0].value, groups[1].value, groups[2].value],
      bestCards: cards,
    }
  }

  if (groups[0].count === 2) {
    return {
      name: 'One Pair',
      score: [1, groups[0].value, ...groups.slice(1).map((g) => g.value)],
      bestCards: cards,
    }
  }

  return { name: 'High Card', score: [0, ...values], bestCards: cards }
}

export function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
  for (let i = 0; i < Math.max(a.score.length, b.score.length); i++) {
    const av = a.score[i] ?? 0
    const bv = b.score[i] ?? 0

    if (av > bv) return 1
    if (av < bv) return -1
  }

  return 0
}

export function evaluateSeven(cards: Card[]): EvaluatedHand {
  const allFiveCardHands = combinations(cards, 5)
  let best = evaluateFive(allFiveCardHands[0])

  for (const hand of allFiveCardHands.slice(1)) {
    const evaluated = evaluateFive(hand)
    if (compareHands(evaluated, best) > 0) {
      best = evaluated
    }
  }

  return best
}