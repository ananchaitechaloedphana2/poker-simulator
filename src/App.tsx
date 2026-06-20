import { useState } from 'react'
import './App.css'
import { runManySimulations, type SummaryResult } from './poker/simulator'

function App() {
  const [heroCard1, setHeroCard1] = useState('As')
  const [heroCard2, setHeroCard2] = useState('Ah')
  const [error, setError] = useState('')
  const [numberOfPlayers, setNumberOfPlayers] = useState(6)
  const [runCount, setRunCount] = useState(100)
  const [allInPlayers, setAllInPlayers] = useState(1)
  const [summary, setSummary] = useState<SummaryResult | null>(null)
  const [lockedBoard, setLockedBoard] = useState({
    flop1: '',
    flop2: '',
    flop3: '',
    turn: '',
    river: '',
  })
  const [playerHands, setPlayerHands] = useState([{ card1: '7s', card2: '2h' }])

  function handleRun() {
    try {
      setError('')
      const result = runManySimulations(
        runCount,
        numberOfPlayers,
        heroCard1,
        heroCard2,
        playerHands,
        lockedBoard
      )
      setSummary(result)
    } catch (err) {
      setSummary(null)
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }

  function handleAllInPlayersChange(value: number) {
    setAllInPlayers(value)
    setPlayerHands((prev) => {
      const next = [...prev]
      while (next.length < value) next.push({ card1: '', card2: '' })
      return next.slice(0, value)
    })
  }

  function handleNumberOfPlayersChange(value: number) {
    setNumberOfPlayers(value)
    const maxAllInPlayers = value - 1
    if (allInPlayers > maxAllInPlayers) {
      handleAllInPlayersChange(maxAllInPlayers)
    }
  }

  const latestResult = summary?.latestResult

  function handleExportCsv() {
    if (!summary) return

    const summaryRows = [
      ['===== SUMMARY ====='],
      ['Generated At', new Date().toLocaleString()],
      ['Total Runs', summary.totalRuns],
      ['Tie Rounds', summary.tieCount],
      [],
      ['===== EQUITY ====='],
    ]

    Object.entries(summary.winCounts).forEach(([name, wins]) => {
      summaryRows.push([
        `${name} Win`,
        wins,
        `${((wins / summary.totalRuns) * 100).toFixed(2)}%`,
      ])
    })

    summaryRows.push([])
    summaryRows.push(['===== MAX WIN STREAK ====='])

    Object.entries(summary.maxWinStreaks).forEach(([name, streak]) => {
      summaryRows.push([`${name} Max Win Streak`, streak])
    })

    const headers = [
      'Run',
      'Hero',
      'AllInPlayers',
      'RandomPlayers',
      'Board',
      'BurnCards',
      'Winner',
      'HeroHand',
      'PlayerResults',
    ]

    const detailRows = summary.allResults.map((run, index) => [
      index + 1,
      run.hero.map((card) => card.code).join(' '),
      run.allInPlayers
        .map((player) => `${player.name}:${player.cards.map((card) => card.code).join(' ')}`)
        .join(' | '),
      run.randomPlayers
        .map((player) => `${player.name}:${player.cards.map((card) => card.code).join(' ')}`)
        .join(' | '),
      run.board.map((card) => card.code).join(' '),
      run.burnCards.map((card) => card.code).join(' '),
      run.winners.join(' | '),
      run.heroHand.name,
      run.playerResults
        .map((player) => `${player.name}:${player.hand.name}:${player.status}`)
        .join(' | '),
    ])

    const csvRows = [
      ...summaryRows,
      [],
      ['===== DETAIL ====='],
      [],
      headers,
      ...detailRows,
    ]

    const csvContent = csvRows
      .map((row) =>
        row
          .map((value) => {
            const text = String(value ?? '')
            const safeText = text.startsWith('=') ? `'${text}` : text
            return `"${safeText.replaceAll('"', '""')}"`
          })
          .join(',')
      )
      .join('\n')

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `poker-simulation-${summary.totalRuns}-runs.csv`
    link.click()

    URL.revokeObjectURL(url)
  }

  function getBoardStatus() {
    const flopCards = [lockedBoard.flop1, lockedBoard.flop2, lockedBoard.flop3].filter(
      (card) => card.trim()
    )
    const hasTurn = Boolean(lockedBoard.turn.trim())
    const hasRiver = Boolean(lockedBoard.river.trim())

    const lockedCards = [
      ...flopCards,
      lockedBoard.turn,
      lockedBoard.river,
    ].filter((card) => card.trim())

    if (lockedCards.length === 0) {
      return {
        stage: 'Pre-Flop',
        lockedText: '-',
        randomText: 'Flop + Turn + River',
        remainingText: '5 community cards',
      }
    }

   if (flopCards.length > 0 && flopCards.length < 3) {
  return {
    stage: 'Partial Flop',
    lockedText: flopCards.join(' '),
    randomText: 'กรุณาใส่ Flop ให้ครบ 3 ใบก่อน',
    remainingText: `${5 - flopCards.length} community cards`,
  }
}

    if (!hasTurn) {
      return {
        stage: 'Flop',
        lockedText: lockedCards.join(' '),
        randomText: 'Turn + River',
        remainingText: '2 community cards',
      }
    }

    if (!hasRiver) {
      return {
        stage: 'Turn',
        lockedText: lockedCards.join(' '),
        randomText: 'River',
        remainingText: '1 community card',
      }
    }

    return {
      stage: 'River',
      lockedText: lockedCards.join(' '),
      randomText: 'No random board cards',
      remainingText: '0 community card',
    }
  }

  const boardStatus = getBoardStatus()

  const isFlopComplete =
  Boolean(lockedBoard.flop1.trim()) &&
  Boolean(lockedBoard.flop2.trim()) &&
  Boolean(lockedBoard.flop3.trim())

const canEditTurn = isFlopComplete
const canEditRiver = isFlopComplete && Boolean(lockedBoard.turn.trim())

  return (
    <div className="container">
      <h1>Poker All-In Pre-Flop Simulator</h1>

      <section className="top-panel">
        <div className="field">
          <label>Players</label>
          <select
            value={numberOfPlayers}
            onChange={(e) => handleNumberOfPlayersChange(Number(e.target.value))}
          >
            {[...Array(8)].map((_, i) => (
              <option key={i + 2}>{i + 2}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Run Count</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={runCount}
            onChange={(e) => setRunCount(Number(e.target.value))}
          />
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
      </section>

      <section className="hands-panel">
        <div className="hand-card hero-card">
          <h2>Hero</h2>
          <div className="card-inputs">
            <input value={heroCard1} onChange={(e) => setHeroCard1(e.target.value)} />
            <input value={heroCard2} onChange={(e) => setHeroCard2(e.target.value)} />
          </div>
        </div>

        <div className="players-grid">
          {playerHands.map((player, index) => (
            <div className="hand-card" key={index}>
              <h2>Player {index + 1}</h2>
              <div className="card-inputs">
                <input
                  value={player.card1}
                  onChange={(e) => {
                    const next = [...playerHands]
                    next[index] = { ...next[index], card1: e.target.value }
                    setPlayerHands(next)
                  }}
                />
                <input
                  value={player.card2}
                  onChange={(e) => {
                    const next = [...playerHands]
                    next[index] = { ...next[index], card2: e.target.value }
                    setPlayerHands(next)
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="board-lock-panel">
        <h2>Board Lock</h2>

        <div className="board-lock-grid">
          <div className="board-group">
            <label>Flop</label>
            <div className="card-inputs">
              <input
                placeholder="Flop 1"
                value={lockedBoard.flop1}
                onChange={(e) =>
                  setLockedBoard({ ...lockedBoard, flop1: e.target.value })
                }
              />
              <input
                placeholder="Flop 2"
                value={lockedBoard.flop2}
                onChange={(e) =>
                  setLockedBoard({ ...lockedBoard, flop2: e.target.value })
                }
              />
              <input
                placeholder="Flop 3"
                value={lockedBoard.flop3}
                onChange={(e) =>
                  setLockedBoard({ ...lockedBoard, flop3: e.target.value })
                }
              />
            </div>
          </div>

          <div className="board-group">
            <label>Turn</label>
            <div className="card-inputs">
              <input
  placeholder="Turn"
  value={lockedBoard.turn}
  disabled={!canEditTurn}
  onChange={(e) =>
    setLockedBoard({ ...lockedBoard, turn: e.target.value })
  }
/>
            </div>
          </div>

          <div className="board-group">
            <label>River</label>
            <div className="card-inputs">
              <input
  placeholder="River"
  value={lockedBoard.river}
  disabled={!canEditRiver}
  onChange={(e) =>
    setLockedBoard({ ...lockedBoard, river: e.target.value })
  }
/>
            </div>
          </div>
        </div>

        <div className="board-status">
          <div>
            <span>Stage</span>
            <strong>{boardStatus.stage}</strong>
          </div>
          <div>
            <span>Locked Cards</span>
            <strong>{boardStatus.lockedText}</strong>
          </div>
          <div>
            <span>Random Remaining</span>
            <strong>{boardStatus.randomText}</strong>
          </div>
          <div>
            <span>To Random</span>
            <strong>{boardStatus.remainingText}</strong>
          </div>
        </div>

        <button
          className="clear-board-btn"
          type="button"
          onClick={() =>
            setLockedBoard({
              flop1: '',
              flop2: '',
              flop3: '',
              turn: '',
              river: '',
            })
          }
        >
          Clear Board
        </button>
      </section>
      <button className="run-btn" onClick={handleRun}>
        Run Simulation
      </button>

      {summary && (
        <button className="export-btn" onClick={handleExportCsv}>
          Export CSV
        </button>
      )}

      {error && <div className="error-box">{error}</div>}

      {summary && (
        <section className="dashboard">
          <div className="dashboard-card">
            <h3>📊 Summary</h3>
            <div className="stat-row">
              <span>Total Runs</span>
              <strong>{summary.totalRuns}</strong>
            </div>
            <div className="stat-row">
              <span>Tie Rounds</span>
              <strong>{summary.tieCount}</strong>
            </div>
          </div>

          <div className="dashboard-card">
            <h3>📈 Equity</h3>
            {Object.entries(summary.winCounts).map(([name, count]) => (
              <div className="stat-row" key={name}>
                <span>{name}</span>
                <strong>
                  {count} ครั้ง ({((count / summary.totalRuns) * 100).toFixed(2)}%)
                </strong>
              </div>
            ))}
          </div>

          <div className="dashboard-card">
            <h3>🔥 Max Win Streak</h3>
            {Object.entries(summary.maxWinStreaks).map(([name, streak]) => (
              <div className="stat-row" key={name}>
                <span>{name}</span>
                <strong>{streak} ครั้ง</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {latestResult && (
        <section className="latest-card">
          <h3>🎴 Latest Run</h3>

          <div className="latest-grid">
            <div>
              <h4>All-In Hands</h4>
              <p>Hero: {latestResult.hero.map((card) => card.code).join(' ')}</p>
              {latestResult.allInPlayers.map((player) => (
                <p key={player.name}>
                  {player.name}: {player.cards.map((card) => card.code).join(' ')}
                </p>
              ))}
            </div>

            <div>
              <h4>Board</h4>
              <p>Burn: {latestResult.burnCards.map((card) => card.code).join(' ')}</p>
              <p>Flop: {latestResult.flop.map((card) => card.code).join(' ')}</p>
              <p>Turn: {latestResult.turn.map((card) => card.code).join(' ')}</p>
              <p>River: {latestResult.river.map((card) => card.code).join(' ')}</p>
              <p>Board: {latestResult.board.map((card) => card.code).join(' ')}</p>
            </div>

            <div>
              <h4>Result</h4>
              <p>Hero Hand: {latestResult.heroHand.name}</p>
              <p>Winner: {latestResult.winners.join(', ')}</p>
              {latestResult.playerResults.map((player) => (
                <p key={player.name}>
                  {player.name}: {player.hand.name} - {player.status}
                </p>
              ))}
            </div>

            <div>
              <h4>Deck Count</h4>
              <p>After Locked: {latestResult.deckCounts.afterLockedCards}</p>
              <p>After Random: {latestResult.deckCounts.afterRandomPlayers}</p>
              <p>After Burn Flop: {latestResult.deckCounts.afterBurnBeforeFlop}</p>
              <p>After Flop: {latestResult.deckCounts.afterFlop}</p>
              <p>After Burn Turn: {latestResult.deckCounts.afterBurnBeforeTurn}</p>
              <p>After Turn: {latestResult.deckCounts.afterTurn}</p>
              <p>After Burn River: {latestResult.deckCounts.afterBurnBeforeRiver}</p>
              <p>After River: {latestResult.deckCounts.afterRiver}</p>
            </div>
          </div>

          {latestResult.randomPlayers.length > 0 && (
            <div className="random-box">
              <h4>Random Players</h4>
              <div className="random-grid">
                {latestResult.randomPlayers.map((player) => (
                  <span key={player.name}>
                    {player.name}: {player.cards.map((card) => card.code).join(' ')}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {summary && (
        <section className="run-history-card">
          <h3>🧾 Run History</h3>

          <div className="run-history-list">
            {summary.allResults.map((run, index) => (
              <div className="run-history-item" key={index}>
                <strong>Run #{index + 1}</strong>

                <span>
                  Board: {run.board.map((card) => card.code).join(' ')}
                </span>

                <span>
                  Winner: {run.winners.join(', ')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default App