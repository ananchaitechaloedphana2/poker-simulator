import { useState } from 'react'
import './App.css'
import { runManySimulations, type SummaryResult, type SimulationResult } from './poker/simulator'
import { PlayingCard } from './components/PlayingCard'

function CardSlot({
  value,
  placeholder,
  disabled = false,
  onClick,
}: {
  value: string
  placeholder: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="card-slot"
      disabled={disabled}
      onClick={onClick}
    >
      {value ? <PlayingCard code={value} /> : <span>{placeholder}</span>}
    </button>
  )
}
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
  const [pickerTarget, setPickerTarget] = useState<string | null>(null)
  const [showRemainingDeck, setShowRemainingDeck] = useState(false)
  const [selectedRun, setSelectedRun] = useState<SimulationResult | null>(null)
  const [selectedRunIndex, setSelectedRunIndex] = useState<number | null>(null)
  function handleRun() {
    try {
      setError('')
      setSelectedRun(null)
      setSelectedRunIndex(null)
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
  const ranks = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']
  const suits = ['s', 'h', 'd', 'c']

  const pickerCards = suits.flatMap((suit) =>
    ranks.map((rank) => ({
      code: `${rank}${suit}`,
    }))
  )

  function getSelectedCards() {
    return [
      heroCard1,
      heroCard2,
      ...playerHands.flatMap((player) => [player.card1, player.card2]),
      lockedBoard.flop1,
      lockedBoard.flop2,
      lockedBoard.flop3,
      lockedBoard.turn,
      lockedBoard.river,
    ].filter((card) => card.trim())
  }

  function isCardUsed(cardCode: string) {
    return getSelectedCards().includes(cardCode)
  }

  const isFlopComplete =
    Boolean(lockedBoard.flop1.trim()) &&
    Boolean(lockedBoard.flop2.trim()) &&
    Boolean(lockedBoard.flop3.trim())

  const canEditTurn = isFlopComplete
  const canEditRiver = isFlopComplete && Boolean(lockedBoard.turn.trim())

  function handlePickCard(cardCode: string) {
    if (!pickerTarget) return
    if (isCardUsed(cardCode)) return

    switch (pickerTarget) {
      case 'hero1':
        setHeroCard1(cardCode)
        break

      case 'hero2':
        setHeroCard2(cardCode)
        break

      case 'flop1':
        setLockedBoard(prev => ({
          ...prev,
          flop1: cardCode,
        }))
        break

      case 'flop2':
        setLockedBoard(prev => ({
          ...prev,
          flop2: cardCode,
        }))
        break

      case 'flop3':
        setLockedBoard(prev => ({
          ...prev,
          flop3: cardCode,
        }))
        break

      case 'turn':
        setLockedBoard(prev => ({
          ...prev,
          turn: cardCode,
        }))
        break

      case 'river':
        setLockedBoard(prev => ({
          ...prev,
          river: cardCode,
        }))
        break
      default:
        if (pickerTarget.startsWith('player-')) {
          const [, playerIndexText, cardKey] = pickerTarget.split('-')
          const playerIndex = Number(playerIndexText)

          setPlayerHands((prev) => {
            const next = [...prev]
            next[playerIndex] = {
              ...next[playerIndex],
              [cardKey]: cardCode,
            }
            return next
          })
        }
        break
    }

    setPickerTarget(null)
  }


  function handleClearSelectedSlot() {
    if (!pickerTarget) return

    switch (pickerTarget) {
      case 'hero1':
        setHeroCard1('')
        break
      case 'hero2':
        setHeroCard2('')
        break
      case 'flop1':
        setLockedBoard((prev) => ({ ...prev, flop1: '' }))
        break
      case 'flop2':
        setLockedBoard((prev) => ({ ...prev, flop2: '' }))
        break
      case 'flop3':
        setLockedBoard((prev) => ({ ...prev, flop3: '' }))
        break
      case 'turn':
        setLockedBoard((prev) => ({ ...prev, turn: '' }))
        break
      case 'river':
        setLockedBoard((prev) => ({ ...prev, river: '' }))
        break
      default:
        if (pickerTarget.startsWith('player-')) {
          const [, playerIndexText, cardKey] = pickerTarget.split('-')
          const playerIndex = Number(playerIndexText)

          setPlayerHands((prev) => {
            const next = [...prev]
            next[playerIndex] = {
              ...next[playerIndex],
              [cardKey]: '',
            }
            return next
          })
        }
        break
    }

    setPickerTarget(null)
  }

  function sortCardsForDisplay(cards: { code: string }[]) {
    const rankOrder = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2']
    const suitOrder = ['s', 'h', 'd', 'c']

    return [...cards].sort((a, b) => {
      const suitA = a.code[1].toLowerCase()
      const suitB = b.code[1].toLowerCase()
      const rankA = a.code[0].toUpperCase()
      const rankB = b.code[0].toUpperCase()

      const suitDiff = suitOrder.indexOf(suitA) - suitOrder.indexOf(suitB)
      if (suitDiff !== 0) return suitDiff

      return rankOrder.indexOf(rankA) - rankOrder.indexOf(rankB)
    })
  }

  const displayRun = selectedRun ?? summary?.latestResult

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
            <CardSlot
              value={heroCard1}
              placeholder="Card 1"
              onClick={() => setPickerTarget('hero1')}
            />
            <CardSlot
              value={heroCard2}
              placeholder="Card 2"
              onClick={() => setPickerTarget('hero2')}
            />
          </div>
        </div>

        <div className="players-grid">
          {playerHands.map((player, index) => (
            <div className="hand-card" key={index}>
              <h2>Player {index + 1}</h2>
              <div className="card-inputs">
                {/* <input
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
                /> */}
                <CardSlot
                  value={player.card1}
                  placeholder="player card1"
                  onClick={() => setPickerTarget(`player-${index}-card1`)}
                />
                <CardSlot
                  value={player.card2}
                  placeholder="player card2"
                  onClick={() => setPickerTarget(`player-${index}-card2`)}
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
              {/* <input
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
              /> */}
              <CardSlot value={lockedBoard.flop1} placeholder="Flop 1" onClick={() => setPickerTarget('flop1')} />
              <CardSlot value={lockedBoard.flop2} placeholder="Flop 2" onClick={() => setPickerTarget('flop2')} />
              <CardSlot value={lockedBoard.flop3} placeholder="Flop 3" onClick={() => setPickerTarget('flop3')} />
            </div>
          </div>

          <div className="board-group">
            <label>Turn</label>
            <div className="card-inputs">
              {/* <input
                placeholder="Turn"
                value={lockedBoard.turn}
                disabled={!canEditTurn}
                onChange={(e) =>
                  setLockedBoard({ ...lockedBoard, turn: e.target.value })
                }
              /> */}
              <CardSlot
                value={lockedBoard.turn}
                placeholder="Turn"
                disabled={!canEditTurn}
                onClick={() => setPickerTarget('turn')}
              />
            </div>
          </div>

          <div className="board-group">
            <label>River</label>
            <div className="card-inputs">
              {/* <input
                placeholder="River"
                value={lockedBoard.river}
                disabled={!canEditRiver}
                onChange={(e) =>
                  setLockedBoard({ ...lockedBoard, river: e.target.value })
                }
              /> */}
              <CardSlot
                value={lockedBoard.river}
                placeholder="River"
                disabled={!canEditRiver}
                onClick={() => setPickerTarget('river')}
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

      {displayRun && (
        <section className="latest-card">
          <h3>
            🎴 {selectedRun
              ? `Replay Run #${selectedRunIndex}`
              : 'Latest Run'}
          </h3>
          {selectedRun && (
            <button
              type="button"
              className="back-latest-btn"
              onClick={() => {
                setSelectedRun(null)
                setSelectedRunIndex(null)
              }}
            >
              Back to Latest Run
            </button>
          )}
          <div className="latest-grid latest-grid-new">
            <div>
              <h4>All-In Hands</h4>
              <p>Hero</p>
              <div className="card-row">
                {displayRun.hero.map((card) => (
                  <PlayingCard key={card.code} code={card.code} />
                ))}
              </div>
              {displayRun.allInPlayers.map((player) => (
                <div key={player.name}>
                  <p>{player.name}</p>
                  <div className="card-row">
                    {player.cards.map((card) => (
                      <PlayingCard key={card.code} code={card.code} />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="board-section">
              <h4>Board</h4>

              <div className="board-flow">
                <div className="burn-step">
                  <p>Burn</p>
                  <div className="disabled-card-row">
                    <PlayingCard code={displayRun.burnCards[0].code} />
                  </div>
                </div>

                <div className="street-step flop-step">
                  <p>Flop</p>
                  <div className="card-row">
                    {displayRun.flop.map((card) => (
                      <PlayingCard key={card.code} code={card.code} />
                    ))}
                  </div>
                </div>

                <div className="burn-step">
                  <p>Burn</p>
                  <div className="disabled-card-row">
                    <PlayingCard code={displayRun.burnCards[1].code} />
                  </div>
                </div>

                <div className="street-step turn-step">
                  <p>Turn</p>
                  <div className="card-row">
                    {displayRun.turn.map((card) => (
                      <PlayingCard key={card.code} code={card.code} />
                    ))}
                  </div>
                </div>

                <div className="burn-step">
                  <p>Burn</p>
                  <div className="disabled-card-row">
                    <PlayingCard code={displayRun.burnCards[2].code} />
                  </div>
                </div>

                <div className="street-step river-step">
                  <p>River</p>
                  <div className="card-row">
                    {displayRun.river.map((card) => (
                      <PlayingCard key={card.code} code={card.code} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bottom-info-row">
              <div className="result-section">
                <h4>Result</h4>

                <p>Hero Hand : {displayRun.heroHand.name}</p>

                <p>
                  Winner :{' '}
                  <span className="win-text">
                    {displayRun.winners.join(', ')}
                  </span>
                </p>

                {displayRun.playerResults.map((player) => (
                  <p key={player.name}>
                    {player.name} : {player.hand.name} -{' '}
                    <span className={player.status === 'WIN' ? 'win-text' : 'lose-text'}>
                      {player.status}
                    </span>
                  </p>
                ))}
              </div>

              <div className="deck-section">
                <h4>Deck Count</h4>

                <div className="deck-count-grid">
                  <div><span>After Locked</span><strong>{displayRun.deckCounts.afterLockedCards}</strong></div>
                  <div><span>After Random</span><strong>{displayRun.deckCounts.afterRandomPlayers}</strong></div>
                  <div><span>Burn Flop</span><strong>{displayRun.deckCounts.afterBurnBeforeFlop}</strong></div>
                  <div><span>After Flop</span><strong>{displayRun.deckCounts.afterFlop}</strong></div>
                  <div><span>Burn Turn</span><strong>{displayRun.deckCounts.afterBurnBeforeTurn}</strong></div>
                  <div><span>After Turn</span><strong>{displayRun.deckCounts.afterTurn}</strong></div>
                  <div><span>Burn River</span><strong>{displayRun.deckCounts.afterBurnBeforeRiver}</strong></div>
                  <div><span>After River</span><strong>{displayRun.deckCounts.afterRiver}</strong></div>
                </div>
                <button
                  className="view-deck-btn"
                  onClick={() => setShowRemainingDeck(true)}
                >
                  View Remaining Deck
                </button>
              </div>
            </div>

          </div>

          {displayRun.randomPlayers.length > 0 && (
            <div className="random-box">
              <h4>Random Players</h4>
              <div className="random-grid">
                {displayRun.randomPlayers.map((player) => (
                  <div className="random-player-card" key={player.name}>
                    <span>{player.name}</span>
                    <div className="card-row disabled-card-row">
                      {player.cards.map((card) => (
                        <PlayingCard key={card.code} code={card.code} />
                      ))}
                    </div>
                  </div>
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
              <div
                className={`run-history-item ${selectedRun === run ? 'selected-run-history' : ''}`}
                key={index}
                onClick={() => {
                  setSelectedRun(run)
                  setSelectedRunIndex(index + 1)
                }}
              >
                <strong>Run #{index + 1}</strong>

                <div className="history-board-section">
                  <span>Board :</span>

                  <div className="history-board-cards">
                    {run.board.map((card) => (
                      <PlayingCard key={card.code} code={card.code} />
                    ))}
                  </div>
                </div>

                <span className="win-text">
                  Winner : {run.winners.join(", ")}
                </span>


              </div>

            ))}
          </div>
        </section>
      )}

      {pickerTarget && (
        <div className="card-picker-backdrop" onClick={() => setPickerTarget(null)}>
          <div className="card-picker-modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-picker-header">
              <h3>Select Card</h3>
              <button type="button" onClick={() => setPickerTarget(null)}>
                ✕
              </button>
            </div>

            <div className="picker-grid">
              {pickerCards.map((card) => {
                const used = isCardUsed(card.code)

                return (
                  <button
                    key={card.code}
                    type="button"
                    disabled={used}
                    className={used ? 'used-card-button' : ''}
                    onClick={() => handlePickCard(card.code)}
                  >
                    <PlayingCard code={card.code} />
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              className="clear-board-btn"
              onClick={handleClearSelectedSlot}
            >
              Clear Slot
            </button>
          </div>
        </div>
      )}

      {
        showRemainingDeck && displayRun?.remainingDeck && (
          <div
            className="card-picker-backdrop"
            onClick={() => setShowRemainingDeck(false)}
          >
            <div
              className="card-picker-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="card-picker-header">
                <h3>
                  Remaining Deck ({displayRun.remainingDeck.length} cards)
                </h3>

                <button onClick={() => setShowRemainingDeck(false)}>
                  ✕
                </button>
              </div>

              <div className="remaining-deck-grid">
                {sortCardsForDisplay(displayRun.remainingDeck).map((card) => (
                  <PlayingCard
                    key={card.code}
                    code={card.code}
                  />
                ))}
              </div>
            </div>
          </div>
        )
      }
    </div>
  )
}

export default App