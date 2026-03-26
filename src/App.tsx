import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw, TerminalSquare } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'ERR_01: CORRUPTED_SECTOR', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'ERR_02: MEMORY_LEAK', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'ERR_03: KERNEL_PANIC', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;
const CANVAS_SIZE = 400;
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE;
const GAME_SPEED = 100;

type Point = { x: number; y: number };

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const snake = useRef<Point[]>([{ x: 10, y: 10 }]);
  const dir = useRef<Point>({ x: 0, y: -1 });
  const nextDir = useRef<Point>({ x: 0, y: -1 });
  const food = useRef<Point>({ x: 5, y: 5 });
  const scoreRef = useRef(0);
  const gameLoopRef = useRef<number | null>(null);

  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  const drawGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      ctx.strokeStyle = Math.random() > 0.95 ? '#ff00ff' : 'rgba(0, 255, 255, 0.15)';
      const offset = Math.random() > 0.9 ? (Math.random() * 6 - 3) : 0;
      ctx.beginPath();
      ctx.moveTo(i + offset, 0);
      ctx.lineTo(i + offset, CANVAS_SIZE);
      ctx.stroke();
      
      ctx.beginPath();
      ctx.moveTo(0, i + offset);
      ctx.lineTo(CANVAS_SIZE, i + offset);
      ctx.stroke();
    }

    ctx.fillStyle = Math.random() > 0.8 ? '#00ffff' : '#ff00ff';
    const fOffset = Math.random() > 0.8 ? 2 : 0;
    ctx.fillRect(food.current.x * CELL_SIZE + fOffset, food.current.y * CELL_SIZE - fOffset, CELL_SIZE, CELL_SIZE);

    snake.current.forEach((segment, index) => {
      if (index === 0) {
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = index % 2 === 0 ? '#00ffff' : '#ff00ff';
      }
      const sOffset = Math.random() > 0.95 ? (Math.random() * 4 - 2) : 0;
      ctx.fillRect(segment.x * CELL_SIZE + sOffset, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    });

    if (Math.random() > 0.85) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0, 255, 255, 0.5)' : 'rgba(255, 0, 255, 0.5)';
      ctx.fillRect(0, Math.random() * CANVAS_SIZE, CANVAS_SIZE, Math.random() * 8);
    }
  }, []);

  const spawnFood = useCallback(() => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!snake.current.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    food.current = newFood;
  }, []);

  const resetGame = useCallback(() => {
    snake.current = [{ x: 10, y: 10 }];
    dir.current = { x: 0, y: -1 };
    nextDir.current = { x: 0, y: -1 };
    scoreRef.current = 0;
    setScore(0);
    setGameOver(false);
    spawnFood();
    setTimeout(drawGame, 0);
  }, [spawnFood, drawGame]);

  const updateGame = useCallback(() => {
    if (gameOver || !gameStarted) return;

    dir.current = nextDir.current;
    const head = snake.current[0];
    const newHead = { x: head.x + dir.current.x, y: head.y + dir.current.y };

    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      setGameOver(true);
      setHighScore(prev => Math.max(prev, scoreRef.current));
      return;
    }

    if (snake.current.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
      setGameOver(true);
      setHighScore(prev => Math.max(prev, scoreRef.current));
      return;
    }

    snake.current.unshift(newHead);

    if (newHead.x === food.current.x && newHead.y === food.current.y) {
      scoreRef.current += 10;
      setScore(scoreRef.current);
      spawnFood();
    } else {
      snake.current.pop();
    }

    drawGame();
  }, [gameOver, gameStarted, spawnFood, drawGame]);

  useEffect(() => {
    if (gameStarted && !gameOver) {
      gameLoopRef.current = window.setInterval(updateGame, GAME_SPEED);
    }
    return () => {
      if (gameLoopRef.current) window.clearInterval(gameLoopRef.current);
    };
  }, [gameStarted, gameOver, updateGame]);

  useEffect(() => {
    drawGame();
  }, [drawGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        if (gameStarted && !gameOver) {
          e.preventDefault();
        }
      }

      if (!gameStarted || gameOver) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (dir.current.y === 0) nextDir.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (dir.current.y === 0) nextDir.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (dir.current.x === 0) nextDir.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (dir.current.x === 0) nextDir.current = { x: 1, y: 0 };
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.log("Play failed", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const playTrack = (index: number) => {
    setCurrentTrack(index);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(error => {
            console.log("Autoplay prevented:", error);
            setIsPlaying(false);
          });
        }
      }
    }
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const startGame = () => {
    setGameStarted(true);
    resetGame();
    if (!isPlaying) {
      setIsPlaying(true);
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#00ffff] font-raw flex flex-col items-center justify-center p-4 relative overflow-hidden bg-noise">
      
      <div className="mb-10 z-10">
        <h1 className="text-5xl md:text-7xl font-bold text-center glitch-text uppercase tracking-widest" data-text="SYS_FAIL // PROTOCOL:SNAKE">
          SYS_FAIL // PROTOCOL:SNAKE
        </h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-start max-w-6xl w-full justify-center z-10">
        
        <div className="relative flex flex-col items-center w-full max-w-[400px]">
          <div className="flex justify-between w-full mb-2 px-2 text-xl font-bold uppercase tracking-widest">
            <span className="text-[#00ffff]">DATA_RECOVERED: {score}</span>
            <span className="text-[#ff00ff]">MAX_INTEGRITY: {highScore}</span>
          </div>

          <div className="tear-box bg-black p-1">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="bg-black block"
            />

            {!gameStarted && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center">
                <TerminalSquare size={48} className="text-[#ff00ff] mb-4 animate-pulse" />
                <button
                  onClick={startGame}
                  className="px-6 py-3 border-4 border-[#00ffff] text-[#00ffff] font-bold text-2xl uppercase hover:bg-[#00ffff] hover:text-black transition-none active:translate-y-1 active:translate-x-1 shadow-[4px_4px_0_#ff00ff] hover:shadow-none"
                >
                  INITIALIZE_SEQUENCE
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center">
                <h2 className="text-5xl font-bold text-[#ff00ff] mb-4 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                <p className="text-2xl mb-8 text-[#00ffff]">DATA_LOST: {score}</p>
                <button
                  onClick={resetGame}
                  className="flex items-center gap-3 px-6 py-3 border-4 border-[#ff00ff] text-[#ff00ff] font-bold text-2xl uppercase hover:bg-[#ff00ff] hover:text-black transition-none active:translate-y-1 active:translate-x-1 shadow-[4px_4px_0_#00ffff] hover:shadow-none"
                >
                  <RefreshCw size={28} />
                  REBOOT_SYS
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="w-full max-w-md tear-box bg-black p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between border-b-4 border-[#ff00ff] pb-4">
            <h2 className="text-3xl font-bold text-[#00ffff] uppercase tracking-widest">
              AUDIO_SUBSYSTEM
            </h2>
            <div className="flex items-center gap-2">
              {isPlaying ? (
                <div className="flex gap-1">
                  <span className="w-2 h-6 bg-[#ff00ff] animate-pulse"></span>
                  <span className="w-2 h-8 bg-[#00ffff] animate-pulse delay-75"></span>
                  <span className="w-2 h-4 bg-[#ff00ff] animate-pulse delay-150"></span>
                </div>
              ) : (
                <div className="w-6 h-6 bg-[#333] border-2 border-[#ff00ff]"></div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-xl text-[#ff00ff] uppercase tracking-widest">ACTIVE_STREAM:</p>
            <p className="text-2xl text-[#00ffff] truncate bg-[#00ffff]/10 p-2 border-l-4 border-[#00ffff]">
              {TRACKS[currentTrack].title}
            </p>
          </div>

          <div className="flex items-center justify-center gap-6 py-4">
            <button
              onClick={() => setCurrentTrack((prev) => (prev - 1 + TRACKS.length) % TRACKS.length)}
              className="p-3 border-2 border-[#00ffff] text-[#00ffff] hover:bg-[#00ffff] hover:text-black active:translate-y-1 active:translate-x-1 shadow-[2px_2px_0_#ff00ff] hover:shadow-none transition-none"
            >
              <SkipBack size={32} />
            </button>
            <button
              onClick={togglePlay}
              className="p-4 border-4 border-[#ff00ff] text-[#ff00ff] hover:bg-[#ff00ff] hover:text-black active:translate-y-1 active:translate-x-1 shadow-[4px_4px_0_#00ffff] hover:shadow-none transition-none"
            >
              {isPlaying ? <Pause size={40} /> : <Play size={40} className="ml-1" />}
            </button>
            <button
              onClick={() => setCurrentTrack((prev) => (prev + 1) % TRACKS.length)}
              className="p-3 border-2 border-[#00ffff] text-[#00ffff] hover:bg-[#00ffff] hover:text-black active:translate-y-1 active:translate-x-1 shadow-[2px_2px_0_#ff00ff] hover:shadow-none transition-none"
            >
              <SkipForward size={32} />
            </button>
          </div>

          <div className="flex items-center gap-4 text-[#00ffff]">
            <VolumeX size={24} />
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full appearance-none bg-transparent"
            />
            <Volume2 size={24} />
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <p className="text-xl text-[#ff00ff] uppercase tracking-widest mb-2 border-b-2 border-[#ff00ff]/30 pb-1">INDEX</p>
            {TRACKS.map((track, idx) => (
              <button
                key={track.id}
                onClick={() => playTrack(idx)}
                className={`text-left px-3 py-2 text-xl transition-none border-2 ${
                  currentTrack === idx
                    ? 'bg-[#00ffff] text-black border-[#00ffff]'
                    : 'text-[#00ffff] border-transparent hover:border-[#ff00ff] hover:bg-[#ff00ff]/10'
                }`}
              >
                [{idx + 1}] {track.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={TRACKS[currentTrack].url}
        onEnded={() => setCurrentTrack((prev) => (prev + 1) % TRACKS.length)}
      />
    </div>
  );
}
