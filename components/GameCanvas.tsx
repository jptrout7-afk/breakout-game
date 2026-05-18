"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { Ball, Brick, GameState, Paddle } from "@/lib/entities";
import { createBall, createBricks, createPaddle, movePaddle, updateBall } from "@/lib/game-engine";
import { getLevel, TOTAL_LEVELS } from "@/lib/levels";

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 550;

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef<{
    ball: Ball | null;
    paddle: Paddle;
    bricks: Brick[];
    keys: Set<string>;
    inputX: number | null; // unified mouse + touch X in canvas coords
    animId: number | null;
    gameState: GameState;
  }>({
    ball: null,
    paddle: createPaddle(CANVAS_WIDTH, CANVAS_HEIGHT, 100),
    bricks: [],
    keys: new Set(),
    inputX: null,
    animId: null,
    gameState: {
      status: "idle",
      score: 0,
      highScore: 0,
      lives: 3,
      level: 1,
    },
  });

  const [uiState, setUiState] = useState<GameState>(stateRef.current.gameState);

  // Load high score on client only
  useEffect(() => {
    const hs = parseInt(localStorage.getItem("breakout-highscore") || "0");
    stateRef.current.gameState.highScore = hs;
    setUiState((s) => ({ ...s, highScore: hs }));
  }, []);

  const syncUI = useCallback(() => {
    setUiState({ ...stateRef.current.gameState });
  }, []);

  const initLevel = useCallback((level: number) => {
    const config = getLevel(level);
    stateRef.current.ball = createBall(CANVAS_WIDTH, CANVAS_HEIGHT, config.ballSpeed);
    stateRef.current.paddle = createPaddle(CANVAS_WIDTH, CANVAS_HEIGHT, config.paddleWidth);
    stateRef.current.bricks = createBricks(level, CANVAS_WIDTH);
  }, []);

  // Convert client coordinates to canvas coordinates accounting for CSS scaling
  const toCanvasX = useCallback((clientX: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return clientX;
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * CANVAS_WIDTH;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { ball, paddle, bricks } = stateRef.current;

    // Background
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 1;
    for (let i = 0; i < CANVAS_WIDTH; i += 40) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_HEIGHT); ctx.stroke();
    }
    for (let i = 0; i < CANVAS_HEIGHT; i += 40) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(CANVAS_WIDTH, i); ctx.stroke();
    }

    // Bricks
    bricks.forEach((b) => {
      if (!b.alive) return;
      const opacity = b.maxHits > 1 ? 0.5 + (0.5 * (b.maxHits - b.hits)) / b.maxHits : 1;
      ctx.globalAlpha = opacity;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.width, b.height, 4);
      ctx.fill();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (b.maxHits > 1) {
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(b.maxHits - b.hits), b.x + b.width / 2, b.y + b.height / 2 + 4);
      }
    });

    // Paddle
    const grad = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x + paddle.width, paddle.y);
    grad.addColorStop(0, "#6366f1");
    grad.addColorStop(1, "#8b5cf6");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(paddle.x + 6, paddle.y + 3, paddle.width - 12, 3);

    // Ball
    if (ball) {
      ctx.shadowColor = "#60a5fa";
      ctx.shadowBlur = 14;
      const ballGrad = ctx.createRadialGradient(ball.x - 2, ball.y - 2, 1, ball.x, ball.y, ball.radius);
      ballGrad.addColorStop(0, "#ffffff");
      ballGrad.addColorStop(1, "#93c5fd");
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }, []);

  const gameLoop = useCallback(() => {
    const s = stateRef.current;
    if (s.gameState.status !== "playing") return;

    s.paddle = movePaddle(s.paddle, s.keys, s.inputX, CANVAS_WIDTH);

    if (s.ball) {
      const result = updateBall(s.ball, s.paddle, s.bricks, CANVAS_WIDTH, CANVAS_HEIGHT);
      s.ball = result.ball;
      s.bricks = result.bricks;

      if (result.scoreGained > 0) {
        s.gameState.score += result.scoreGained;
        if (s.gameState.score > s.gameState.highScore) {
          s.gameState.highScore = s.gameState.score;
          localStorage.setItem("breakout-highscore", String(s.gameState.highScore));
        }
        syncUI();
      }

      if (result.lost) {
        s.gameState.status = "gameover";
        syncUI();
        draw();
        return;
      }

      const allCleared = s.bricks.every((b) => !b.alive);
      if (allCleared) {
        if (s.gameState.level >= TOTAL_LEVELS) {
          s.gameState.status = "clear";
          syncUI();
          draw();
          return;
        }
        s.gameState.level += 1;
        initLevel(s.gameState.level);
        syncUI();
      }
    }

    draw();
    s.animId = requestAnimationFrame(gameLoop);
  }, [draw, initLevel, syncUI]);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    if (s.animId) cancelAnimationFrame(s.animId);
    s.gameState = {
      status: "playing",
      score: 0,
      highScore: s.gameState.highScore,
      lives: 3,
      level: 1,
    };
    s.inputX = null;
    initLevel(1);
    syncUI();
    s.animId = requestAnimationFrame(gameLoop);
  }, [gameLoop, initLevel, syncUI]);

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.gameState.status === "playing") {
      s.gameState.status = "paused";
      if (s.animId) cancelAnimationFrame(s.animId);
      syncUI();
    } else if (s.gameState.status === "paused") {
      s.gameState.status = "playing";
      syncUI();
      s.animId = requestAnimationFrame(gameLoop);
    }
  }, [gameLoop, syncUI]);

  useEffect(() => {
    draw();

    const onKey = (e: KeyboardEvent) => {
      stateRef.current.keys.add(e.key);
      if (e.key === "p" || e.key === "P" || e.key === "Escape") togglePause();
    };
    const onKeyUp = (e: KeyboardEvent) => stateRef.current.keys.delete(e.key);

    // Mouse
    const onMouseMove = (e: MouseEvent) => {
      stateRef.current.inputX = toCanvasX(e.clientX);
    };
    const onMouseLeave = () => {
      // keep last position when mouse leaves canvas
    };

    // Touch
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      stateRef.current.inputX = toCanvasX(touch.clientX);
    };
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      stateRef.current.inputX = toCanvasX(touch.clientX);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    // Track mouse on window so paddle follows even when cursor leaves canvas
    window.addEventListener("mousemove", onMouseMove);

    const canvas = canvasRef.current;
    canvas?.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas?.addEventListener("touchstart", onTouchStart, { passive: false });

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousemove", onMouseMove);
      canvas?.removeEventListener("touchmove", onTouchMove);
      canvas?.removeEventListener("touchstart", onTouchStart);
      if (stateRef.current.animId) cancelAnimationFrame(stateRef.current.animId);
    };
  }, [draw, togglePause, toCanvasX]);

  const { status } = uiState;

  return (
    <div className="flex flex-col items-center gap-3 w-full px-2">
      {/* HUD */}
      <div className="flex w-full max-w-[800px] justify-between px-1 text-xs sm:text-sm font-mono">
        <span className="text-purple-400">LV <span className="text-white font-bold">{uiState.level}</span></span>
        <span className="text-yellow-400">SCORE <span className="text-white font-bold">{uiState.score}</span></span>
        <span className="text-blue-400">BEST <span className="text-white font-bold">{uiState.highScore}</span></span>
      </div>

      {/* Canvas wrapper — scales canvas to fit screen width */}
      <div
        ref={wrapperRef}
        className="relative w-full max-w-[800px]"
        style={{ aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}` }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="absolute inset-0 w-full h-full rounded-xl border border-white/10 touch-none"
          style={{ cursor: "none" }}
        />

        {/* Overlay */}
        {status !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-black/75 gap-4 sm:gap-6 px-4">
            {status === "idle" && (
              <>
                <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-widest">BREAKOUT</h1>
                <p className="text-slate-400 text-xs sm:text-sm text-center">
                  마우스 드래그 또는 ← → 키로 패들 조작<br className="hidden sm:block" />
                  <span className="sm:hidden">손가락으로 화면을 드래그하세요</span>
                </p>
                <button
                  onClick={startGame}
                  className="px-6 py-3 sm:px-8 sm:py-3 bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-bold rounded-full transition-all text-base sm:text-lg"
                >
                  게임 시작
                </button>
              </>
            )}
            {status === "paused" && (
              <>
                <h2 className="text-3xl sm:text-4xl font-bold text-white">일시 정지</h2>
                <button
                  onClick={togglePause}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold rounded-full transition-all text-base sm:text-lg"
                >
                  계속하기
                </button>
              </>
            )}
            {status === "gameover" && (
              <>
                <h2 className="text-3xl sm:text-5xl font-bold text-red-500">GAME OVER</h2>
                <p className="text-white text-base sm:text-xl">
                  최종 점수: <span className="text-yellow-400 font-bold">{uiState.score}</span>
                </p>
                <button
                  onClick={startGame}
                  className="px-6 py-3 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-bold rounded-full transition-all text-base sm:text-lg"
                >
                  다시 시작
                </button>
              </>
            )}
            {status === "clear" && (
              <>
                <h2 className="text-3xl sm:text-5xl font-bold text-yellow-400">CLEAR!</h2>
                <p className="text-white text-base sm:text-xl">
                  최종 점수: <span className="text-yellow-400 font-bold">{uiState.score}</span>
                </p>
                <button
                  onClick={startGame}
                  className="px-6 py-3 bg-yellow-500 hover:bg-yellow-400 active:bg-yellow-600 text-black font-bold rounded-full transition-all text-base sm:text-lg"
                >
                  다시 시작
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Controls hint */}
      <div className="flex gap-4 items-center">
        {status === "playing" && (
          <button
            onClick={togglePause}
            className="text-slate-500 hover:text-slate-300 text-xs border border-slate-700 rounded px-2 py-1 transition-colors"
          >
            ⏸ 일시정지
          </button>
        )}
        <p className="text-slate-600 text-xs hidden sm:block">P / ESC — 일시정지</p>
      </div>
    </div>
  );
}
