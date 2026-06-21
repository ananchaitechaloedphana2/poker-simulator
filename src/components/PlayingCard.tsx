type PlayingCardProps = {
  code: string
}

function getSuitSymbol(suit: string) {
  switch (suit.toLowerCase()) {
    case 's':
      return '♠'
    case 'h':
      return '♥'
    case 'd':
      return '♦'
    case 'c':
      return '♣'
    default:
      return ''
  }
}

function getSuitClass(suit: string) {
  switch (suit.toLowerCase()) {
    case 's':
      return 'suit-spade'
    case 'h':
      return 'suit-heart'
    case 'd':
      return 'suit-diamond'
    case 'c':
      return 'suit-club'
    default:
      return ''
  }
}

function getDisplayRank(rank: string) {
  if (rank.toUpperCase() === 'T') {
    return '10'
  }

  return rank.toUpperCase()
}

export function PlayingCard({ code }: PlayingCardProps) {
  const rank = code[0]?.toUpperCase() ?? ''
  const suit = code[1]?.toLowerCase() ?? ''

  const displayRank = getDisplayRank(rank)
  const suitSymbol = getSuitSymbol(suit)
  const suitClass = getSuitClass(suit)

  return (
    <div className={`playing-card ${suitClass}`}>
      <div className="card-corner">
        <div className="card-corner-rank">{displayRank}</div>
        <div className="card-corner-suit">{suitSymbol}</div>
      </div>

      <div className="card-rank-big">{displayRank}</div>
    </div>
  )
}