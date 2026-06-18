import { useState } from 'react'
import './App.css'
import { runOneSimulation, type SimulationResult } from './poker/simulator'

function App() {
  const [heroCard1, setHeroCard1] = useState('As')
  const [heroCard2, setHeroCard2] = useState('Ah')
  // const [player1Card1, setPlayer1Card1] = useState('7s')
  // const [player1Card2, setPlayer1Card2] = useState('2h')
  const [result, setResult] = useState<SimulationResult | null>(null)
  const [error, setError] = useState('')
  const [numberOfPlayers, setNumberOfPlayers] = useState(6)
  const [allInPlayers, setAllInPlayers] = useState(1)
  const [playerHands, setPlayerHands] = useState([
    { card1: '7s', card2: '2h' },
  ])
  function handleRun() {
    try {
      setError('')
      const simulation = runOneSimulation(
        numberOfPlayers,
        heroCard1,
        heroCard2,
        playerHands
      )
      setResult(simulation)
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }
  function handleAllInPlayersChange(value: number) {
    setAllInPlayers(value)

    setPlayerHands((prev) => {
      const next = [...prev]

      while (next.length < value) {
        next.push({ card1: '', card2: '' })
      }

      return next.slice(0, value)
    })
  }

  return (
    <div className="container">
      <h1>Poker All-In Pre-Flop Simulator</h1>

      <div className="panel">
        <div className="field">
          <label>Number of Players</label>
          <select
            value={numberOfPlayers}
            onChange={(e) => setNumberOfPlayers(Number(e.target.value))}
          >
            {[...Array(8)].map((_, i) => (
              <option key={i + 2}>{i + 2}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Run Count</label>
          <input type="number" defaultValue={100} />
        </div>

        <div className="field">
          <label>All-In Players</label>
          <select
            value={allInPlayers}
            onChange={(e) => handleAllInPlayersChange(Number(e.target.value))}
          >
            {[...Array(numberOfPlayers - 1)].map((_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card-section">
        <h2>Hero</h2>
        <input value={heroCard1} onChange={(e) => setHeroCard1(e.target.value)} />
        <input value={heroCard2} onChange={(e) => setHeroCard2(e.target.value)} />
      </div>

      <div className="card-section">
        {playerHands.map((player, index) => (
          <div className="card-section" key={index}>
            <h2>Player {index + 1}</h2>

            <input
              value={player.card1}
              onChange={(e) => {
                const next = [...playerHands]
                next[index].card1 = e.target.value
                setPlayerHands(next)
              }}
            />

            <input
              value={player.card2}
              onChange={(e) => {
                const next = [...playerHands]
                next[index].card2 = e.target.value
                setPlayerHands(next)
              }}
            />
          </div>
        ))}
      </div>

      <button className="run-btn" onClick={handleRun}>
        Run Simulation
      </button>

      <div className="result-box">
        {error && <p className="error">{error}</p>}

        {result ? (
          <div>
            <p>Hero: {result.hero.map((card) => card.code).join(' ')}</p>
            {result.allInPlayers.map((player) => (
              <p key={player.name}>
                {player.name}: {player.cards.map((card) => card.code).join(' ')}
              </p>
            ))}
            {result.randomPlayers.length > 0 && (
              <>
                <hr />
                <p>Random Players</p>
                {result.randomPlayers.map((player) => (
                  <p key={player.name}>
                    {player.name}: {player.cards.map((card) => card.code).join(' ')}
                  </p>
                ))}
              </>
            )}
            <hr />

            <p>Burn Cards: {result.burnCards.map((card) => card.code).join(' ')}</p>
            <p>Flop: {result.flop.map((card) => card.code).join(' ')}</p>
            <p>Turn: {result.turn.map((card) => card.code).join(' ')}</p>
            <p>River: {result.river.map((card) => card.code).join(' ')}</p>
            <p>Board: {result.board.map((card) => card.code).join(' ')}</p>

            <hr />
            <p>Hero Hand: {result.heroHand.name}</p>
            <p>
              Winner:{' '}
              {result.winners.length > 0
                ? result.winners.join(', ')
                : 'Tie'}
            </p>

            {result.playerResults.map((player) => (
              <p key={player.name}>
                {player.name}: {player.hand.name} - {player.status}
              </p>
            ))}
            <p>After Locked Cards: {result.deckCounts.afterLockedCards}</p>
            <p>After Random Players: {result.deckCounts.afterRandomPlayers}</p>
            <p>After Burn Before Flop: {result.deckCounts.afterBurnBeforeFlop}</p>
            <p>After Flop: {result.deckCounts.afterFlop}</p>
            <p>After Burn Before Turn: {result.deckCounts.afterBurnBeforeTurn}</p>
            <p>After Turn: {result.deckCounts.afterTurn}</p>
            <p>After Burn Before River: {result.deckCounts.afterBurnBeforeRiver}</p>
            <p>After River: {result.deckCounts.afterRiver}</p>
          </div>
        ) : (
          !error && <p>Result will appear here</p>
        )}
      </div>
    </div>
  )
}

export default App