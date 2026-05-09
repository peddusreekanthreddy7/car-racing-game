import { useEffect, useRef, useState, useCallback } from 'react'
import './App.css'

const ROAD_WIDTH = 400
const ROAD_HEIGHT = 600
const CAR_WIDTH = 50
const CAR_HEIGHT = 90
const PLAYER_SPEED = 6
const LANE_POSITIONS = [40, 130, 220, 310]

function getRandomLane() {
  return LANE_POSITIONS[Math.floor(Math.random() * LANE_POSITIONS.length)]
}

function rectsCollide(a, b) {
  return (
    a.x < b.x + CAR_WIDTH &&
    a.x + CAR_WIDTH > b.x &&
    a.y < b.y + CAR_HEIGHT &&
    a.y + CAR_HEIGHT > b.y
  )
}

export default function App() {
  const [playerX, setPlayerX] = useState(ROAD_WIDTH / 2 - CAR_WIDTH / 2)
  const [enemies, setEnemies] = useState([])
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [roadOffset, setRoadOffset] = useState(0)

  const keysRef = useRef({})
  const playerXRef = useRef(playerX)
  const enemiesRef = useRef(enemies)
  const gameOverRef = useRef(gameOver)
  const scoreRef = useRef(score)
  const lastSpawnRef = useRef(0)
  const animationRef = useRef(null)

  playerXRef.current = playerX
  enemiesRef.current = enemies
  gameOverRef.current = gameOver
  scoreRef.current = score

  const restart = useCallback(() => {
    setPlayerX(ROAD_WIDTH / 2 - CAR_WIDTH / 2)
    setEnemies([])
    setScore(0)
    setGameOver(false)
    setRoadOffset(0)
    lastSpawnRef.current = 0
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      keysRef.current[e.key] = true
      if ((e.key === 'r' || e.key === 'R') && gameOverRef.current) {
        restart()
      }
    }
    const handleKeyUp = (e) => {
      keysRef.current[e.key] = false
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [restart])

  useEffect(() => {
    let lastTime = performance.now()

    const loop = (now) => {
      const dt = now - lastTime
      lastTime = now

      if (gameOverRef.current) {
        animationRef.current = requestAnimationFrame(loop)
        return
      }

      const keys = keysRef.current
      let nextX = playerXRef.current
      if (keys['ArrowLeft'] || keys['a'] || keys['A']) nextX -= PLAYER_SPEED
      if (keys['ArrowRight'] || keys['d'] || keys['D']) nextX += PLAYER_SPEED
      nextX = Math.max(20, Math.min(ROAD_WIDTH - CAR_WIDTH - 20, nextX))
      setPlayerX(nextX)

      const speed = 4 + Math.min(scoreRef.current / 50, 6)
      setRoadOffset((prev) => (prev + speed) % 80)

      lastSpawnRef.current += dt
      const spawnInterval = Math.max(700, 1500 - scoreRef.current * 5)

      let nextEnemies = enemiesRef.current
        .map((e) => ({ ...e, y: e.y + speed }))
        .filter((e) => e.y < ROAD_HEIGHT + CAR_HEIGHT)

      if (lastSpawnRef.current > spawnInterval) {
        lastSpawnRef.current = 0
        const lane = getRandomLane()
        const tooClose = nextEnemies.some(
          (e) => Math.abs(e.x - lane) < CAR_WIDTH + 10 && e.y < 150
        )
        if (!tooClose) {
          nextEnemies = [
            ...nextEnemies,
            {
              id: Math.random(),
              x: lane,
              y: -CAR_HEIGHT,
              color: ['#ff5252', '#ffb142', '#7bed9f', '#70a1ff', '#eccc68'][
                Math.floor(Math.random() * 5)
              ],
            },
          ]
        }
      }

      const playerRect = { x: nextX, y: ROAD_HEIGHT - CAR_HEIGHT - 20 }
      const hit = nextEnemies.some((e) => rectsCollide(playerRect, e))

      setEnemies(nextEnemies)

      if (hit) {
        setGameOver(true)
        setHighScore((h) => Math.max(h, scoreRef.current))
      } else {
        setScore((s) => s + 1)
      }

      animationRef.current = requestAnimationFrame(loop)
    }

    animationRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animationRef.current)
  }, [])

  const playerY = ROAD_HEIGHT - CAR_HEIGHT - 20

  return (
    <div className="game-container">
      <h1 className="title">🏎️ Car Racing</h1>

      <div className="hud">
        <div className="score">Score: {score}</div>
        <div className="high-score">Best: {highScore}</div>
      </div>

      <div
        className="road"
        style={{ width: ROAD_WIDTH, height: ROAD_HEIGHT }}
      >
        <div
          className="lane-marker"
          style={{ backgroundPositionY: `${roadOffset}px` }}
        />
        <div
          className="lane-marker right"
          style={{ backgroundPositionY: `${roadOffset}px` }}
        />

        <Car x={playerX} y={playerY} color="#00d2ff" isPlayer />

        {enemies.map((e) => (
          <Car key={e.id} x={e.x} y={e.y} color={e.color} />
        ))}

        {gameOver && (
          <div className="game-over">
            <h2>Game Over</h2>
            <p>Final Score: {score}</p>
            <button onClick={restart}>Restart</button>
            <small>or press R</small>
          </div>
        )}
      </div>

      <div className="controls">
        <p>← → or A/D to steer</p>
      </div>
    </div>
  )
}

function Car({ x, y, color, isPlayer }) {
  return (
    <div
      className={`car ${isPlayer ? 'player' : 'enemy'}`}
      style={{
        left: x,
        top: y,
        width: CAR_WIDTH,
        height: CAR_HEIGHT,
        background: color,
      }}
    >
      <div className="windshield" />
      <div className="wheel wheel-tl" />
      <div className="wheel wheel-tr" />
      <div className="wheel wheel-bl" />
      <div className="wheel wheel-br" />
    </div>
  )
}
