import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Position, Direction, GameStatus, Track } from '../types';
import { audioSynth } from '../lib/audioSynth';
import { Gamepad, Play, RotateCcw, Volume2, Trophy, Keyboard, Smartphone } from 'lucide-react';

interface SnakeGameProps {
  activeTrack: Track;
  isPlayingMusic: boolean;
  onHighScoreChange?: (highScore: number) => void;
  onScoreChange?: (score: number) => void;
  onGameStatusChange?: (status: GameStatus) => void;
}

const GRID_SIZE = 20;

export const SnakeGame: React.FC<SnakeGameProps> = ({
  activeTrack,
  isPlayingMusic,
  onHighScoreChange,
  onScoreChange,
  onGameStatusChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Game state
  const [snake, setSnake] = useState<Position[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const [direction, setDirection] = useState<Direction>('UP');
  const [lastDirection, setLastDirection] = useState<Direction>('UP');
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [gameStatus, setGameStatus] = useState<GameStatus>('IDLE');
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('snake_highscore') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [controlMode, setControlMode] = useState<'keyboard' | 'touch'>(() => {
    // Detect typical mobile screen sizes
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768 ? 'touch' : 'keyboard';
    }
    return 'keyboard';
  });

  // State refs for bulletproof game loop syncing without timer reset bugs
  const directionRef = useRef<Direction>('UP');
  const lastDirectionRef = useRef<Direction>('UP');
  const foodRef = useRef<Position>({ x: 5, y: 5 });
  const scoreRef = useRef<number>(0);
  const highScoreRef = useRef<number>(highScore);

  // Stable references for parent callbacks to prevent effect re-runs
  const onHighScoreChangeRef = useRef(onHighScoreChange);
  const onScoreChangeRef = useRef(onScoreChange);
  const onGameStatusChangeRef = useRef(onGameStatusChange);

  // Keep callback refs updated with the latest prop values
  useEffect(() => {
    onHighScoreChangeRef.current = onHighScoreChange;
  }, [onHighScoreChange]);

  useEffect(() => {
    onScoreChangeRef.current = onScoreChange;
  }, [onScoreChange]);

  useEffect(() => {
    onGameStatusChangeRef.current = onGameStatusChange;
  }, [onGameStatusChange]);

  // Sync state changes to refs
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    lastDirectionRef.current = lastDirection;
  }, [lastDirection]);

  useEffect(() => {
    foodRef.current = food;
  }, [food]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  // Track state sync to parent App using stable tracking refs
  useEffect(() => {
    if (onScoreChangeRef.current) {
      onScoreChangeRef.current(score);
    }
  }, [score]);

  useEffect(() => {
    if (onGameStatusChangeRef.current) {
      onGameStatusChangeRef.current(gameStatus);
    }
  }, [gameStatus]);

  // Food pulsing frames
  const [pulseScale, setPulseScale] = useState<number>(1);
  const pulseDirectionRef = useRef<number>(1);

  // Generate random food position not on the snake body
  const spawnFood = useCallback((currentSnake: Position[]): Position => {
    let newFood: Position;
    let isOnSnake = true;
    let attempts = 0;

    while (isOnSnake && attempts < 200) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      
      isOnSnake = currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      );
      attempts++;
    }
    return newFood! || { x: 3, y: 3 };
  }, []);

  // Soft game reset with randomized start position and movement direction
  const resetGame = useCallback(() => {
    const directions: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    const randomDir = directions[Math.floor(Math.random() * directions.length)];

    // Grid size is 20x20. Spawn head within safe coordinates [4..15]
    const headX = Math.floor(Math.random() * 12) + 4;
    const headY = Math.floor(Math.random() * 12) + 4;

    const initialSnake: Position[] = [];
    initialSnake.push({ x: headX, y: headY });

    // Populate body following the movement flow
    if (randomDir === 'UP') {
      initialSnake.push({ x: headX, y: headY + 1 });
      initialSnake.push({ x: headX, y: headY + 2 });
    } else if (randomDir === 'DOWN') {
      initialSnake.push({ x: headX, y: headY - 1 });
      initialSnake.push({ x: headX, y: headY - 2 });
    } else if (randomDir === 'LEFT') {
      initialSnake.push({ x: headX + 1, y: headY });
      initialSnake.push({ x: headX + 2, y: headY });
    } else { // RIGHT
      initialSnake.push({ x: headX - 1, y: headY });
      initialSnake.push({ x: headX - 2, y: headY });
    }

    setSnake(initialSnake);
    setDirection(randomDir);
    directionRef.current = randomDir;
    setLastDirection(randomDir);
    lastDirectionRef.current = randomDir;

    const initialFood = spawnFood(initialSnake);
    setFood(initialFood);
    foodRef.current = initialFood;

    setScore(0);
    scoreRef.current = 0;
    
    setGameStatus('PLAYING');
    if (canvasRef.current) {
      canvasRef.current.focus();
    }
  }, [spawnFood]);

  // Handle keystrokes
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Prevent screen scrolling when pressing arrow/space keys during gameplay or when canvas has focus
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key) &&
        (isFocused || gameStatus === 'PLAYING')
      ) {
        e.preventDefault();
      }

      if (gameStatus !== 'PLAYING') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          resetGame();
        }
        return;
      }

      let newDir: Direction | null = null;
      const lastDir = lastDirectionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (lastDir !== 'DOWN') newDir = 'UP';
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (lastDir !== 'UP') newDir = 'DOWN';
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (lastDir !== 'RIGHT') newDir = 'LEFT';
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (lastDir !== 'LEFT') newDir = 'RIGHT';
          break;
        default:
          break;
      }

      if (newDir) {
        setDirection(newDir);
        directionRef.current = newDir;
        // Play minimal audio click to confirm input has been registered
        audioSynth.triggerMove();
      }
    },
    [gameStatus, resetGame, isFocused]
  );

  // Directly set direction from on-screen buttons
  const applyDirection = (newDir: Direction) => {
    if (gameStatus !== 'PLAYING') return;

    // Validate anti-backtrack
    const lastDir = lastDirectionRef.current;
    if (newDir === 'UP' && lastDir === 'DOWN') return;
    if (newDir === 'DOWN' && lastDir === 'UP') return;
    if (newDir === 'LEFT' && lastDir === 'RIGHT') return;
    if (newDir === 'RIGHT' && lastDir === 'LEFT') return;

    setDirection(newDir);
    directionRef.current = newDir;
    audioSynth.triggerMove();
  };

  // Set up listeners for keyboard
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // Adjust game interval length based on BPM
  const getGameSpeed = useCallback(() => {
    const tempo = activeTrack.tempo;
    const speed = Math.max(70, 220 - (tempo - 100) * 1.5);
    return speed;
  }, [activeTrack]);

  const gameSpeed = getGameSpeed();

  // Main game loop timer (stably triggered only by status shifts or speed classes)
  useEffect(() => {
    if (gameStatus !== 'PLAYING') return;

    const intervalId = setInterval(() => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        let nextHead = { ...head };
        const currentDir = directionRef.current;

        switch (currentDir) {
          case 'UP':
            nextHead.y -= 1;
            break;
          case 'DOWN':
            nextHead.y += 1;
            break;
          case 'LEFT':
            nextHead.x -= 1;
            break;
          case 'RIGHT':
            nextHead.x += 1;
            break;
        }

        setLastDirection(currentDir);
        lastDirectionRef.current = currentDir;

        // Grid Boundaries Collision Check (Hard Borders / Retro Arcade style)
        if (
          nextHead.x < 0 ||
          nextHead.x >= GRID_SIZE ||
          nextHead.y < 0 ||
          nextHead.y >= GRID_SIZE
        ) {
          audioSynth.triggerGameOver();
          setGameStatus('GAME_OVER');
          return prevSnake;
        }

        // Tail Self Collision Check
        const selfCollision = prevSnake.some(
          (segment) => segment.x === nextHead.x && segment.y === nextHead.y
        );
        if (selfCollision) {
          audioSynth.triggerGameOver();
          setGameStatus('GAME_OVER');
          return prevSnake;
        }

        const currentFood = foodRef.current;
        const ateFood = nextHead.x === currentFood.x && nextHead.y === currentFood.y;
        let newSnake = [nextHead, ...prevSnake];

        if (ateFood) {
          audioSynth.triggerEat();
          
          const currentScore = scoreRef.current;
          const nextScore = currentScore + 10;
          setScore(nextScore);
          scoreRef.current = nextScore;

          // Check against highscore
          const currentHighScore = highScoreRef.current;
          if (nextScore > currentHighScore) {
            setHighScore(nextScore);
            highScoreRef.current = nextScore;
            localStorage.setItem('snake_highscore', nextScore.toString());
            if (onHighScoreChangeRef.current) {
              onHighScoreChangeRef.current(nextScore);
            }
          }

          // Spawn new food
          const newFood = spawnFood(newSnake);
          setFood(newFood);
          foodRef.current = newFood;
        } else {
          // Normal step, pop the tail
          newSnake.pop();
        }

        return newSnake;
      });
    }, gameSpeed);

    return () => clearInterval(intervalId);
  }, [gameStatus, gameSpeed]);

  // Draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const cellSize = width / GRID_SIZE;

    // Clear background
    ctx.fillStyle = '#06070a'; // very deep digital slate
    ctx.fillRect(0, 0, width, height);

    // Draw grid background lines with cyber-cyber aesthetic
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(width, i * cellSize);
      ctx.stroke();
    }

    // Get track specific styles
    const accentCol = activeTrack.accentColor;

    // 1. Draw glowing cyberpunk grid boundary borders (Neon border glow)
    ctx.strokeStyle = gameStatus === 'PLAYING' ? accentCol : '#3f3f46';
    ctx.lineWidth = 3;
    ctx.shadowBlur = gameStatus === 'PLAYING' ? 12 : 2;
    ctx.shadowColor = accentCol;
    ctx.strokeRect(1.5, 1.5, width - 3, height - 3);

    // 2. Draw Food with pulsing neon radius
    const foodX = food.x * cellSize + cellSize / 2;
    const foodY = food.y * cellSize + cellSize / 2;
    
    // Draw outer glow radiation for food
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#f43f5e'; // Deep rose pink neon food for high visibility
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.beginPath();
    ctx.arc(foodX, foodY, (cellSize / 2.5) * (1 + 0.15 * Math.sin(Date.now() / 150)), 0, Math.PI * 2);
    ctx.fill();

    // Solid inner core
    ctx.fillStyle = '#f43f5e';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(foodX, foodY, cellSize / 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 3. Draw Snake Segment by Segment
    snake.forEach((segment, idx) => {
      const x = segment.x * cellSize;
      const y = segment.y * cellSize;
      const pad = idx === 0 ? 1 : 2; // Head is slightly wider than body

      // Setup neon drop shadow
      ctx.shadowBlur = idx === 0 ? 14 : 7;
      ctx.shadowColor = accentCol;
      ctx.fillStyle = idx === 0 ? '#ffffff' : accentCol; // Highlight head white for visibility

      // Draw rounded rect or circle segments
      const radius = idx === 0 ? cellSize / 2.5 : cellSize / 3.5;
      ctx.beginPath();
      ctx.arc(x + cellSize / 2, y + cellSize / 2, radius, 0, Math.PI * 2);
      ctx.fill();

      // Clear shadows for secondary accents to save canvas CPU
      ctx.shadowBlur = 0;

      // Draw shiny core inside head for professional detail
      if (idx === 0) {
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.arc(x + cellSize / 2, y + cellSize / 2, radius / 2, 0, Math.PI * 2);
        ctx.fill();
        
        // Direction indicators (eyes)
        ctx.fillStyle = '#111318';
        const eyeOffset = radius / 2.2;
        ctx.beginPath();
        if (direction === 'UP' || direction === 'DOWN') {
          ctx.arc(x + cellSize / 2 - eyeOffset, y + cellSize / 2, 2, 0, Math.PI * 2);
          ctx.arc(x + cellSize / 2 + eyeOffset, y + cellSize / 2, 2, 0, Math.PI * 2);
        } else {
          ctx.arc(x + cellSize / 2, y + cellSize / 2 - eyeOffset, 2, 0, Math.PI * 2);
          ctx.arc(x + cellSize / 2, y + cellSize / 2 + eyeOffset, 2, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    });

  }, [snake, food, direction, gameStatus, activeTrack]);

  return (
    <div 
      className="flex flex-col items-center w-full"
      id="snake-game-wrapper"
    >
      {/* Upper status ribbon with floating stats */}
      <div className="flex justify-between items-center w-full max-w-sm mb-3 px-1">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <Trophy className="w-4 h-4 text-amber-500 animate-pulse" />
          <span>HI SCORE:</span>
          <span className="text-zinc-100 font-bold tracking-wider">{highScore}</span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Controls toggle button */}
          <button
            onClick={() => setControlMode(prev => prev === 'keyboard' ? 'touch' : 'keyboard')}
            className="flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono rounded bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white transition-colors"
            title="Toggle input modes"
          >
            {controlMode === 'keyboard' ? (
              <>
                <Keyboard className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">KEYBOARD</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">TOUCHPAD</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Screen console box frame */}
      <div 
        ref={containerRef}
        className="relative w-full max-w-[24rem] aspect-square rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 shadow-2xl p-0.5 group focus:outline-none"
        style={{
          boxShadow: gameStatus === 'PLAYING' 
            ? `0 0 40px -15px ${activeTrack.accentColor}33` 
            : '0 10px 30px -10px rgba(0,0,0,0.8)'
        }}
        tabIndex={0}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onClick={() => {
          if (canvasRef.current) canvasRef.current.focus();
        }}
        id="arcade-cabinet-frame"
      >
        {/* Canvas Engine */}
        <canvas
          ref={canvasRef}
          width={380}
          height={380}
          className="w-full h-full block rounded-[10px] outline-none"
        />

        {/* Floating Focus Indicator (when not focused and keyboard is selected) */}
        {!isFocused && gameStatus === 'PLAYING' && controlMode === 'keyboard' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/85 backdrop-blur-xs transition-opacity duration-300 pointer-events-none">
            <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/90 text-center max-w-[280px]">
              <Keyboard className="w-8 h-8 mx-auto mb-2 text-zinc-400 animate-bounce" />
              <p className="text-sm font-semibold text-zinc-200">Controls Suspended</p>
              <p className="text-xs text-zinc-400 mt-1">Click the arcade window to focus directional controls.</p>
            </div>
          </div>
        )}

        {/* Start / Intro Screen */}
        {gameStatus === 'IDLE' && (
          <div 
            onClick={(e) => {
              e.stopPropagation();
              resetGame();
            }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/90 text-center p-6 select-none cursor-pointer hover:bg-zinc-950/85 transition-colors"
            id="idle-screen-overlay"
          >
            <span 
              className="text-xs font-mono tracking-widest text-zinc-500 mb-1"
              id="grid-active-tag"
            >
              [ ARCADE SECTOR_01 ]
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white mb-2">
              SNAKE <span className="text-zinc-500 font-light">SYNTH</span>
            </h2>
            <p className="text-xs text-zinc-400 max-w-[260px] mb-6">
              Synthesized game ticks sync with the BPM of the active soundtrack! Let's navigate the grid.
            </p>

            <button
              onClick={(e) => {
                e.stopPropagation();
                resetGame();
              }}
              className="group/btn relative z-30 flex items-center gap-2.5 px-6 py-3 rounded-full font-mono text-sm font-bold tracking-wide text-black border-2 transition-all duration-300 transform active:scale-95 cursor-pointer hover:scale-105"
              style={{
                backgroundColor: activeTrack.accentColor,
                borderColor: activeTrack.accentColor,
                boxShadow: `0 0 20px ${activeTrack.accentColor}66`
              }}
              id="game-start-btn"
            >
              <Play className="w-4 h-4 fill-black" />
              PLAY ARCADE
            </button>
            
            <div className="mt-8 text-[10px] font-mono text-zinc-500 flex flex-col gap-1">
              <div>WASD / Arrow Keys to steer</div>
              <div>Space / Enter to launch</div>
            </div>
          </div>
        )}

        {/* Game Over Screen Overlay */}
        {gameStatus === 'GAME_OVER' && (
          <div 
            onClick={(e) => {
              e.stopPropagation();
              resetGame();
            }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-zinc-950/95 text-center p-6 select-none animated fadeIn cursor-pointer hover:bg-zinc-950/90 transition-colors"
            id="gameover-screen-overlay"
          >
            <span className="text-xs font-mono tracking-widest text-[#f43f5e] mb-1 animate-pulse font-semibold">
              // COLLISION EMITTED //
            </span>
            <h2 className="text-4xl font-black tracking-tighter text-white mb-2" style={{ textShadow: '0 0 10px #f43f5e66' }}>
              GAME OVER
            </h2>
            <p className="text-xs text-zinc-400 max-w-[240px] mb-5">
              Your snake hit the wall or looped its tail coordinate grid!
            </p>

            {/* Score Showcase */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 min-w-[160px] mb-6">
              <span className="block text-[10px] font-mono text-zinc-500">SCORE EARNED</span>
              <span className="text-2xl font-bold tracking-widest text-zinc-100">{score}</span>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                resetGame();
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full font-mono text-xs font-bold text-black border-2 transition-all duration-300 transform active:scale-95 cursor-pointer hover:scale-105 z-30"
              style={{
                backgroundColor: activeTrack.accentColor,
                borderColor: activeTrack.accentColor,
                boxShadow: `0 0 20px ${activeTrack.accentColor}44`
              }}
              id="game-replay-btn"
            >
              <RotateCcw className="w-3.5 h-3.5 animate-spin-reverse" />
              REPLAY ARCADE
            </button>
          </div>
        )}

        {/* Small Active Score Display inside Canvas Corner */}
        {gameStatus === 'PLAYING' && (
          <div className="absolute top-4 left-4 bg-zinc-950/80 backdrop-blur-xs border border-zinc-800/80 px-2.5 py-1 rounded font-mono text-xs text-zinc-200 shadow-md">
            <span className="text-zinc-500 mr-1">SCORE</span>
            <span className="font-bold tracking-wider">{score}</span>
          </div>
        )}
      </div>

      {/* Touch/On-screen arrow pad controls */}
      {controlMode === 'touch' && gameStatus === 'PLAYING' && (
        <div 
          className="flex flex-col items-center mt-5 mb-2 w-full max-w-[12rem] touch-none select-none"
          id="directional-touch-pad"
        >
          {/* UP */}
          <button
            onClick={() => applyDirection('UP')}
            className={`w-11 h-11 mb-1 rounded-lg flex items-center justify-center border font-bold text-center text-zinc-200 active:scale-90 transition-transform ${
              direction === 'UP' ? 'bg-zinc-800 border-zinc-500' : 'bg-zinc-900 border-zinc-800'
            }`}
            style={{ borderColor: direction === 'UP' ? activeTrack.accentColor : '' }}
          >
            ▲
          </button>
          
          <div className="flex gap-10">
            {/* LEFT */}
            <button
              onClick={() => applyDirection('LEFT')}
              className={`w-11 h-11 rounded-lg flex items-center justify-center border font-bold text-center text-zinc-200 active:scale-90 transition-transform ${
                direction === 'LEFT' ? 'bg-zinc-800 border-zinc-500' : 'bg-zinc-900 border-zinc-800'
              }`}
              style={{ borderColor: direction === 'LEFT' ? activeTrack.accentColor : '' }}
            >
              ◀
            </button>
            {/* RIGHT */}
            <button
              onClick={() => applyDirection('RIGHT')}
              className={`w-11 h-11 rounded-lg flex items-center justify-center border font-bold text-center text-zinc-200 active:scale-90 transition-transform ${
                direction === 'RIGHT' ? 'bg-zinc-800 border-zinc-500' : 'bg-zinc-900 border-zinc-800'
              }`}
              style={{ borderColor: direction === 'RIGHT' ? activeTrack.accentColor : '' }}
            >
              ▶
            </button>
          </div>

          {/* DOWN */}
          <button
            onClick={() => applyDirection('DOWN')}
            className={`w-11 h-11 mt-1 rounded-lg flex items-center justify-center border font-bold text-center text-zinc-200 active:scale-90 transition-transform ${
              direction === 'DOWN' ? 'bg-zinc-800 border-zinc-500' : 'bg-zinc-900 border-zinc-800'
            }`}
            style={{ borderColor: direction === 'DOWN' ? activeTrack.accentColor : '' }}
          >
            ▼
          </button>
        </div>
      )}

      {/* Floating status tag if playing in keyboard mode */}
      {gameStatus === 'PLAYING' && controlMode === 'keyboard' && (
        <p className="text-[10px] font-mono text-zinc-500 mt-3 text-center sm:block hidden">
          Use Keyboard <span className="text-zinc-400 font-bold">W / A / S / D</span> or <span className="text-zinc-400 font-bold">Arrows</span> to steer on the grid.
        </p>
      )}
    </div>
  );
};
