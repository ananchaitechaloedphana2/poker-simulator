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

export function PlayingCard({ code }: PlayingCardProps) {
  const rank = code[0]?.toUpperCase() ?? ''
  const suit = code[1]?.toLowerCase() ?? ''

  return (
  <div className={`playing-card ${getSuitClass(suit)}`}>
    <div className="card-top">{getSuitSymbol(suit)}</div>
    <div className="card-rank-big">{rank}</div>
  </div>
)
}

