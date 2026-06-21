import { useRef, useState } from 'react'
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
  const [runMode, setRunMode] = useState<'fast' | 'replay'>('fast')
  const [replaySpeed, setReplaySpeed] = useState(1000)
  const replaySpeedRef = useRef(replaySpeed)
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  // const [targetRunCount, setTargetRunCount] = useState<number | null>(null)
  const [targetRunCount, setTargetRunCount] = useState(runCount)
  const targetRunCountRef = useRef(runCount)
  const [allInPlayers, setAllInPlayers] = useState(1)
  const [summary, setSummary] = useState<SummaryResult | null>(null)
  const [lockedBoard, setLockedBoard] = useState({
    flop1: '',
    flop2: '',
    flop3: '',
    turn: '',
    river: '',
  })
  const [playerHands, setPlayerHands] = useState([{ card1: 'Ad', card2: 'Ac' }])
  const [pickerTarget, setPickerTarget] = useState<string | null>(null)
  const [showRemainingDeck, setShowRemainingDeck] = useState(false)
  const [selectedRun, setSelectedRun] = useState<SimulationResult | null>(null)
  const [selectedRunIndex, setSelectedRunIndex] = useState<number | null>(null)
  const [boardViewStage, setBoardViewStage] = useState<'preflop' | 'flop' | 'turn' | 'river' | 'all'>('all')
  const [isReplayingSelectedRun, setIsReplayingSelectedRun] = useState(false)
  const [liveReplayStage, setLiveReplayStage] = useState<
    'idle' |
    'deal-players' |
    'burn-flop' |
    'flop' |
    'burn-turn' |
    'turn' |
    'burn-river' |
    'river' |
    'result'
  >('idle')
  const stopReplayRef = useRef(false)

  function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  function buildSummaryFromResults(results: SimulationResult[]): SummaryResult {
    const winCounts: Record<string, number> = {}
    const equityScores: Record<string, number> = {}
    const currentWinStreaks: Record<string, number> = {}
    const maxWinStreaks: Record<string, number> = {}

    let tieCount = 0

    results.forEach((run) => {
      const allNames = [
        'Hero',
        ...run.playerResults.map((player) => player.name),
      ]

      allNames.forEach((name) => {
        if (!(name in winCounts)) {
          winCounts[name] = 0
          equityScores[name] = 0
          currentWinStreaks[name] = 0
          maxWinStreaks[name] = 0
        }
      })

      if (run.winners.length > 1) {
        tieCount++
      }

      const equityShare = 1 / run.winners.length

      run.winners.forEach((winner) => {
        if (!(winner in winCounts)) {
          winCounts[winner] = 0
          equityScores[winner] = 0
          currentWinStreaks[winner] = 0
          maxWinStreaks[winner] = 0
        }

        winCounts[winner] += 1
        equityScores[winner] += equityShare
      })

      allNames.forEach((name) => {
        if (run.winners.length === 1 && run.winners[0] === name) {
          currentWinStreaks[name] += 1
          maxWinStreaks[name] = Math.max(
            maxWinStreaks[name],
            currentWinStreaks[name]
          )
        } else {
          currentWinStreaks[name] = 0
        }
      })
    })

    return {
      totalRuns: results.length,
      winCounts,
      equityScores,
      tieCount,
      maxWinStreaks,
      latestResult: results[results.length - 1],
      allResults: [...results],
    }
  }

  async function runReplayFromResults(
    startingResults: SimulationResult[],
    targetRuns: number
  ) {
    const allResults = [...startingResults]

    for (let i = allResults.length; i < targetRuns; i++) {
      if (stopReplayRef.current) {
        break
      }

      const oneRunSummary = runManySimulations(
        1,
        numberOfPlayers,
        heroCard1,
        heroCard2,
        playerHands,
        lockedBoard
      )

      const oneRun = oneRunSummary.allResults[0]
      setSummary(buildSummaryFromResults([...allResults, oneRun]))

      setLiveReplayStage('deal-players')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('burn-flop')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('flop')
      await sleep(replaySpeedRef.current * 0.25)

      setLiveReplayStage('burn-turn')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('turn')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('burn-river')
      await sleep(replaySpeedRef.current * 0.10)

      setLiveReplayStage('river')
      await sleep(replaySpeedRef.current * 0.20)

      setLiveReplayStage('result')

      allResults.push(oneRun)
      setSummary(buildSummaryFromResults(allResults))

      await sleep(replaySpeedRef.current * 0.25)
    }
  }

  async function handleRun() {
    try {
      stopReplayRef.current = false
      setIsPaused(false)

      targetRunCountRef.current = runCount
      setTargetRunCount(runCount)

      setError('')
      setSelectedRun(null)
      setSelectedRunIndex(null)
      setShowRemainingDeck(false)

      if (runMode === 'fast') {
        const result = runManySimulations(
          runCount,
          numberOfPlayers,
          heroCard1,
          heroCard2,
          playerHands,
          lockedBoard
        )

        setSummary(result)
        return
      }

      setIsRunning(true)
      setSummary(null)

      await runReplayFromResults([], runCount)
    } catch (err) {
      setSummary(null)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsRunning(false)
    }
  }

  async function handleReplaySelectedRun() {
    if (!selectedRun) return
    if (isReplayingSelectedRun) return

    setIsReplayingSelectedRun(true)
    setShowRemainingDeck(false)
    setBoardViewStage('all')

    try {
      setLiveReplayStage('deal-players')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('burn-flop')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('flop')
      await sleep(replaySpeedRef.current * 0.25)

      setLiveReplayStage('burn-turn')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('turn')
      await sleep(replaySpeedRef.current * 0.15)

      setLiveReplayStage('burn-river')
      await sleep(replaySpeedRef.current * 0.10)

      setLiveReplayStage('river')
      await sleep(replaySpeedRef.current * 0.20)

      setLiveReplayStage('result')
      await sleep(replaySpeedRef.current * 0.25)
    } finally {
      setIsReplayingSelectedRun(false)
    }
  }

  async function handleResume() {
    if (!summary) return
    if (summary.totalRuns >= targetRunCount) return

    try {
      stopReplayRef.current = false
      setIsPaused(false)
      setIsRunning(true)
      setError('')
      setSelectedRun(null)
      setSelectedRunIndex(null)
      setShowRemainingDeck(false)

      const currentResults = [...summary.allResults]
      const remainingRuns = targetRunCount - currentResults.length

      if (runMode === 'fast') {
        const restSummary = runManySimulations(
          remainingRuns,
          numberOfPlayers,
          heroCard1,
          heroCard2,
          playerHands,
          lockedBoard
        )

        setSummary(
          buildSummaryFromResults([
            ...currentResults,
            ...restSummary.allResults,
          ])
        )

        return
      }

      await runReplayFromResults(currentResults, targetRunCount)
    } catch (err) {
      setSummary(null)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsRunning(false)
    }
  }

  function handleCancelReplay() {
    stopReplayRef.current = false
    setIsPaused(false)
    setIsRunning(false)
    setTargetRunCount(runCount)
    setSummary(null)
    setSelectedRun(null)
    setSelectedRunIndex(null)
    setShowRemainingDeck(false)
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
  const showFlop =
    boardViewStage === 'flop' ||
    boardViewStage === 'turn' ||
    boardViewStage === 'river' ||
    boardViewStage === 'all'

  const showTurn =
    boardViewStage === 'turn' ||
    boardViewStage === 'river' ||
    boardViewStage === 'all'

  const showRiver =
    boardViewStage === 'river' ||
    boardViewStage === 'all'

  const showBurnFlop = showFlop
  const showBurnTurn = showTurn
  const showBurnRiver = showRiver

  const isLiveReplay =
    (isRunning && runMode === 'replay') || isReplayingSelectedRun

  const liveShowPlayers =
    !isLiveReplay || liveReplayStage !== 'idle'

  const liveShowBurnFlop =
    !isLiveReplay ||
    ['burn-flop', 'flop', 'burn-turn', 'turn', 'burn-river', 'river', 'result'].includes(liveReplayStage)

  const liveShowFlop =
    !isLiveReplay ||
    ['flop', 'burn-turn', 'turn', 'burn-river', 'river', 'result'].includes(liveReplayStage)

  const liveShowBurnTurn =
    !isLiveReplay ||
    ['burn-turn', 'turn', 'burn-river', 'river', 'result'].includes(liveReplayStage)

  const liveShowTurn =
    !isLiveReplay ||
    ['turn', 'burn-river', 'river', 'result'].includes(liveReplayStage)

  const liveShowBurnRiver =
    !isLiveReplay ||
    ['burn-river', 'river', 'result'].includes(liveReplayStage)

  const liveShowRiver =
    !isLiveReplay ||
    ['river', 'result'].includes(liveReplayStage)

  const liveShowResult =
    !isLiveReplay || liveReplayStage === 'result'
  const shouldShowWinnerGlow = liveShowResult

  function isDisplayWinner(name: string) {
    return shouldShowWinnerGlow && displayRun?.winners.includes(name)
  }
  function getLiveStageClass(stage: typeof liveReplayStage) {
    return isLiveReplay && liveReplayStage === stage ? 'active-live-stage' : ''
  }

  function getLiveStageText() {
    switch (liveReplayStage) {
      case 'deal-players':
        return 'Dealing Players'
      case 'burn-flop':
        return 'Burn before Flop'
      case 'flop':
        return 'Revealing Flop'
      case 'burn-turn':
        return 'Burn before Turn'
      case 'turn':
        return 'Revealing Turn'
      case 'burn-river':
        return 'Burn before River'
      case 'river':
        return 'Revealing River'
      case 'result':
        return 'Showing Result'
      default:
        return 'Preparing Replay'
    }
  }

  const replayProgressPercent =
    summary && targetRunCount > 0
      ? Math.min((summary.totalRuns / targetRunCount) * 100, 100)
      : 0

  function getHeroOutcome() {
    if (!displayRun) {
      return null
    }

    const heroIsWinner = displayRun.winners.includes('Hero')

    if (heroIsWinner && displayRun.winners.length > 1) {
      return {
        text: 'HERO TIE',
        detail: `Split pot with ${displayRun.winners.filter((winner) => winner !== 'Hero').join(', ')}`,
        className: 'hero-outcome-tie',
        icon: '🤝',
      }
    }

    if (heroIsWinner) {
      return {
        text: 'HERO WIN',
        detail: `${displayRun.heroHand.name}`,
        className: 'hero-outcome-win',
        icon: '🎉',
      }
    }

    return {
      text: 'HERO LOSE',
      detail: `Winner: ${displayRun.winners.join(', ')}`,
      className: 'hero-outcome-lose',
      icon: '😵',
    }
  }

   const heroOutcome = getHeroOutcome()
  // const resultPanelHeight = displayRun
  //   ? Math.max(360, 150 + displayRun.playerResults.length * 54)
  //   : 360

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
          <label>Run Mode</label>
          <select
            value={runMode}
            onChange={(e) => setRunMode(e.target.value as 'fast' | 'replay')}
          >
            <option value="fast">Fast</option>
            <option value="replay">Replay</option>
          </select>
        </div>

        <div className="field">
          <label>Replay Speed</label>
          <select
            value={replaySpeed}
            onChange={(e) => {
              const nextSpeed = Number(e.target.value)
              setReplaySpeed(nextSpeed)
              replaySpeedRef.current = nextSpeed
            }}
            disabled={runMode !== 'replay'}
          >
            <option value={500}>0.5 sec</option>
            <option value={1000}>1 sec</option>
            <option value={2000}>2 sec</option>
          </select>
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
      <div className="run-actions">
        <button className="run-btn" onClick={handleRun} disabled={isRunning}>
          {isRunning ? 'Running Replay...' : 'Run Simulation'}
        </button>

        {isRunning && (
          <button
            className="stop-btn"
            type="button"
            onClick={() => {
              stopReplayRef.current = true
              setIsPaused(true)
              setIsRunning(false)
            }}
          >
            Stop
          </button>
        )}

        {isPaused && summary && summary.totalRuns < targetRunCount && (
          <button
            className="resume-btn"
            type="button"
            onClick={handleResume}
          >
            Resume
          </button>
        )}

        {isPaused && (
          <button
            className="cancel-replay-btn"
            type="button"
            onClick={handleCancelReplay}
          >
            Cancel
          </button>
        )}

        {summary && (
          <button className="export-btn" onClick={handleExportCsv}>
            Export CSV
          </button>
        )}
      </div>

      {isPaused && summary && (
        <div className="pause-status">
          Paused at {summary.totalRuns} / {targetRunCount} runs
        </div>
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
            {Object.entries(summary.equityScores).map(([name, score]) => (
              <div className="stat-row" key={name}>
                <span>{name}</span>
                <strong>
                  {((score / summary.totalRuns) * 100).toFixed(2)}%
                </strong>
              </div>
            ))}
          </div>

          <div className="dashboard-card">
            <h3>🏆 Win Count</h3>
            {Object.entries(summary.winCounts).map(([name, count]) => (
              <div className="stat-row" key={name}>
                <span>{name}</span>
                <strong>{count} ครั้ง</strong>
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
          <div
            className={`hero-outcome-banner ${liveShowResult && heroOutcome ? heroOutcome.className : 'hero-outcome-pending'
              }`}
          >
            {liveShowResult && heroOutcome ? (
              <>
                <div className="hero-outcome-main">
                  <span>{heroOutcome.icon}</span>
                  <strong>{heroOutcome.text}</strong>
                </div>
                <p>{heroOutcome.detail}</p>
              </>
            ) : (
              <>
                <div className="hero-outcome-main">
                  <span>⏳</span>
                  <strong>REPLAYING HAND</strong>
                </div>
                <p>{getLiveStageText()}</p>
              </>
            )}
          </div>

          <div
            className={`replay-progress-slot ${isLiveReplay && summary && !isReplayingSelectedRun
              ? ''
              : 'replay-progress-slot-empty'
              }`}
          >
            <div className="replay-progress-card">
              <div className="replay-progress-top">
                <strong>
                  Replay Run {summary?.totalRuns ?? 0} / {targetRunCount}
                </strong>
                <span>{getLiveStageText()}</span>
              </div>

              <div className="replay-progress-track">
                <div
                  className="replay-progress-fill"
                  style={{ width: `${replayProgressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="board-view-controls">
            <button onClick={() => setBoardViewStage('preflop')}>Pre-Flop</button>
            <button onClick={() => setBoardViewStage('flop')}>Flop</button>
            <button onClick={() => setBoardViewStage('turn')}>Turn</button>
            <button onClick={() => setBoardViewStage('river')}>River</button>
            <button onClick={() => setBoardViewStage('all')}>Show All</button>
          </div>

          {selectedRun && (
            <div className="selected-run-actions">
              <button
                type="button"
                className="replay-this-run-btn"
                disabled={isReplayingSelectedRun}
                onClick={handleReplaySelectedRun}
              >
                {isReplayingSelectedRun ? 'Replaying...' : 'Replay This Run'}
              </button>

              <button
                type="button"
                className="back-latest-btn"
                disabled={isReplayingSelectedRun}
                onClick={() => {
                  setSelectedRun(null)
                  setSelectedRunIndex(null)
                  setLiveReplayStage('idle')
                }}
              >
                Back to Latest Run
              </button>
            </div>
          )}

          {/* {isReplayingSelectedRun && (
            <div className="selected-replay-status">
              {getLiveStageText()}
            </div>
          )} */}

          <div className="latest-grid latest-grid-new">
            <div>
              <h4>All-In Hands</h4>

              <div className={`allin-player-card ${isDisplayWinner('Hero') ? 'winner-glow' : ''}`}>
                <p>Hero</p>
                <div className="card-row">
                  {displayRun.hero.map((card) => (
                    <PlayingCard key={card.code} code={card.code} />
                  ))}
                </div>
              </div>

              {displayRun.allInPlayers.map((player) => (
                <div
                  key={player.name}
                  className={`allin-player-card ${isDisplayWinner(player.name) ? 'winner-glow' : ''}`}
                >
                  <p>{player.name}</p>
                  <div className="card-row">
                    {player.cards.map((card) => (
                      <PlayingCard key={card.code} code={card.code} />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="latest-main-column">
              <div className="board-section">
                <h4>Board</h4>

                <div className="board-flow">
                  <div className={`burn-step ${getLiveStageClass('burn-flop')}`}>
                    <p>Burn</p>
                    <div className="disabled-card-row board-card-placeholders">
                      <div className="board-card-slot">
                        {showBurnFlop && liveShowBurnFlop && (
                          <PlayingCard code={displayRun.burnCards[0].code} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={`street-step flop-step ${getLiveStageClass('flop')}`}>
                    <p>Flop</p>
                    <div className="card-row board-card-placeholders">
                      {displayRun.flop.map((card) => (
                        <div key={card.code} className="board-card-slot">
                          {showFlop && liveShowFlop && (
                            <PlayingCard code={card.code} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`burn-step ${getLiveStageClass('burn-turn')}`}>
                    <p>Burn</p>
                    <div className="disabled-card-row board-card-placeholders">
                      <div className="board-card-slot">
                        {showBurnTurn && liveShowBurnTurn && (
                          <PlayingCard code={displayRun.burnCards[1].code} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={`street-step turn-step ${getLiveStageClass('turn')}`}>
                    <p>Turn</p>
                    <div className="card-row board-card-placeholders">
                      {displayRun.turn.map((card) => (
                        <div key={card.code} className="board-card-slot">
                          {showTurn && liveShowTurn && (
                            <PlayingCard code={card.code} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={`burn-step ${getLiveStageClass('burn-river')}`}>
                    <p>Burn</p>
                    <div className="disabled-card-row board-card-placeholders">
                      <div className="board-card-slot">
                        {showBurnRiver && liveShowBurnRiver && (
                          <PlayingCard code={displayRun.burnCards[2].code} />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={`street-step river-step ${getLiveStageClass('river')}`}>
                    <p>River</p>
                    <div className="card-row board-card-placeholders">
                      {displayRun.river.map((card) => (
                        <div key={card.code} className="board-card-slot">
                          {showRiver && liveShowRiver && (
                            <PlayingCard code={card.code} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bottom-info-row">
                <div className={`result-section ${getLiveStageClass('result')}`}>
                  <h4>Result</h4>

                  {liveShowResult ? (
                    <>
                      <div
                        className={`result-row ${displayRun.winners.includes('Hero') ? 'result-row-win' : 'result-row-lose'
                          }`}
                      >
                        <span>Hero Hand</span>
                        <strong>{displayRun.heroHand.name}</strong>
                        <em>{displayRun.winners.includes('Hero') ? 'WIN' : 'LOSE'}</em>
                      </div>

                      <div className="result-winner-box">
                        <span>Winner :</span>
                        <strong>{displayRun.winners.join(', ')}</strong>
                      </div>

                      {displayRun.playerResults.map((player) => (
                        <div
                          key={player.name}
                          className={`result-row ${player.status === 'WIN' ? 'result-row-win' : 'result-row-lose'
                            }`}
                        >
                          <span>{player.name}</span>
                          <strong>{player.hand.name}</strong>
                          <em>{player.status}</em>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="result-placeholder-list">
                      <div className="result-row result-row-placeholder">
                        <span>Hero Hand</span>
                        <strong>Revealing...</strong>
                        <em>...</em>
                      </div>

                      <div className="result-winner-box result-winner-placeholder">
                        <span>Winner :</span>
                        <strong>Revealing...</strong>
                      </div>

                      {displayRun.playerResults.map((player) => (
                        <div key={player.name} className="result-row result-row-placeholder">
                          <span>{player.name}</span>
                          <strong>Revealing...</strong>
                          <em>...</em>
                        </div>
                      ))}
                    </div>
                  )}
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
          </div>

          {liveShowPlayers &&
            displayRun.randomPlayers.length > 0 && (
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
                className={`run-history-item ${selectedRun === run ? 'selected-run-history' : ''
                  } ${run.winners.includes('Hero') ? 'hero-win-history' : ''}`}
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

                <span className="history-winners">
                  Winner :
                  {run.winners.map((winner) => (
                    <strong
                      key={winner}
                      className={winner === 'Hero' ? 'hero-winner-badge' : 'winner-badge'}
                    >
                      {winner}
                    </strong>
                  ))}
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