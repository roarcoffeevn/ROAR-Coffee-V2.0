import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Coins,
  Gift,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';

interface RoarPlinkoGameProps {
  lang: string;
  config?: GameConfigRecord;
  rewards: GameRewardRecord[];
  remainingFreeToday: number;
  isSignedIn: boolean;
  userPoints: number;
  savedProgress?: { current_level: number; max_level: number; best_score: number; state_json?: any };
  onSaveProgress?: (payload: { currentLevel: number; maxLevel: number; bestScore: number; stateJson?: any }) => void;
  onPlayReal: (useExtraPoints: boolean, score: number) => Promise<any>;
  onRequireLogin: () => void;
  onDemoResult: (reward: GameRewardRecord) => void;
}

interface PlinkoBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  trail: Array<{ x: number; y: number }>;
  settled: boolean;
}

interface Peg {
  x: number;
  y: number;
  hitFlash: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const CANVAS_W = 460;
const CANVAS_H = 440;
const BALLS_PER_ROUND = 5;

const SLOTS = [
  { mult: 5, points: 250, label: 'x5', sub: 'VIP', bg: '#B45309', glow: '#FDE68A' },
  { mult: 2, points: 110, label: 'x2', sub: 'GOLD', bg: '#047857', glow: '#6EE7B7' },
  { mult: 1.5, points: 75, label: 'x1.5', sub: 'ROAR', bg: '#065F46', glow: '#34D399' },
  { mult: 1, points: 45, label: 'x1', sub: 'PHIN', bg: '#1E3A2F', glow: '#A7F3D0' },
  { mult: 1.5, points: 75, label: 'x1.5', sub: 'ROAR', bg: '#065F46', glow: '#34D399' },
  { mult: 2, points: 110, label: 'x2', sub: 'GOLD', bg: '#047857', glow: '#6EE7B7' },
  { mult: 5, points: 250, label: 'x5', sub: 'VIP', bg: '#B45309', glow: '#FDE68A' },
];

function buildPegs(): Peg[] {
  const pegs: Peg[] = [];
  const rows = 8;
  const topY = 74;
  const rowGap = 36;
  const colGap = 44;
  for (let r = 0; r < rows; r++) {
    const count = r + 3;
    const rowWidth = (count - 1) * colGap;
    const startX = (CANVAS_W - rowWidth) / 2;
    for (let c = 0; c < count; c++) {
      pegs.push({
        x: startX + c * colGap,
        y: topY + r * rowGap,
        hitFlash: 0,
      });
    }
  }
  return pegs;
}

export const RoarPlinkoGame: React.FC<RoarPlinkoGameProps> = ({
  lang,
  config,
  rewards,
  remainingFreeToday,
  isSignedIn,
  userPoints,
  savedProgress,
  onSaveProgress,
  onPlayReal,
  onRequireLogin,
  onDemoResult,
}) => {
  const isVi = lang === 'vi';
  const minScoreToWin = config?.min_score_to_win ?? 300;
  const extraCost = config?.extra_play_cost_points ?? 20;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pegsRef = useRef<Peg[]>(buildPegs());
  const ballsRef = useRef<PlinkoBall[]>([]);
  const sparksRef = useRef<Spark[]>([]);
  const slotBounceRef = useRef<number[]>(SLOTS.map(() => 0));
  const nextBallIdRef = useRef(1);
  const dropXRef = useRef(CANVAS_W / 2);

  const [dropX, setDropX] = useState<number>(CANVAS_W / 2);
  const [ballsLeft, setBallsLeft] = useState<number>(BALLS_PER_ROUND);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(Number(savedProgress?.best_score || 0));
  const [lastHitLabel, setLastHitLabel] = useState<string>('');
  const [roundDone, setRoundDone] = useState<boolean>(false);
  const [claimedRound, setClaimedRound] = useState<boolean>(false);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showFireworks, setShowFireworks] = useState<boolean>(false);

  const scoreRef = useRef(0);
  const ballsLeftRef = useRef(BALLS_PER_ROUND);
  const soundRef = useRef(true);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    dropXRef.current = dropX;
  }, [dropX]);

  useEffect(() => {
    if (score > 0 || bestScore > 0) {
      onSaveProgress?.({
        currentLevel: 1,
        maxLevel: 1,
        bestScore: Math.max(bestScore, score),
        stateJson: { bestScore: Math.max(bestScore, score) },
      });
    }
  }, [score, bestScore, onSaveProgress]);

  const dropBall = useCallback((customX?: number) => {
    if (ballsLeftRef.current <= 0) return;
    const launchX = Math.max(96, Math.min(CANVAS_W - 96, customX ?? dropXRef.current));
    const jitter = (Math.random() - 0.5) * 1.4;
    ballsRef.current.push({
      id: nextBallIdRef.current++,
      x: launchX,
      y: 34,
      vx: jitter,
      vy: 0.8,
      radius: 8.5,
      trail: [],
      settled: false,
    });
    ballsLeftRef.current -= 1;
    setBallsLeft(ballsLeftRef.current);
    if (soundRef.current) gameSound.mergeDrop();
  }, []);

  const resetRound = useCallback(() => {
    ballsRef.current = [];
    sparksRef.current = [];
    slotBounceRef.current = SLOTS.map(() => 0);
    scoreRef.current = 0;
    ballsLeftRef.current = BALLS_PER_ROUND;
    setScore(0);
    setBallsLeft(BALLS_PER_ROUND);
    setLastHitLabel('');
    setRoundDone(false);
    setClaimedRound(false);
    setShowFireworks(false);
  }, []);

  // Main 60fps physics & render loop
  useEffect(() => {
    let rafId = 0;
    const slotTop = CANVAS_H - 58;
    const slotW = (CANVAS_W - 32) / SLOTS.length;

    const tick = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // Physics update
      const pegs = pegsRef.current;
      const balls = ballsRef.current;
      const sparks = sparksRef.current;

      for (const p of pegs) {
        if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - 0.08);
      }
      for (let i = 0; i < slotBounceRef.current.length; i++) {
        if (slotBounceRef.current[i] > 0) {
          slotBounceRef.current[i] = Math.max(0, slotBounceRef.current[i] - 0.08);
        }
      }

      for (const b of balls) {
        if (b.settled) continue;
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 9) b.trail.shift();

        b.vy += 0.27;
        b.vx *= 0.996;
        b.x += b.vx;
        b.y += b.vy;

        // Side walls
        if (b.x < 22 + b.radius) {
          b.x = 22 + b.radius;
          b.vx = Math.abs(b.vx) * 0.65;
        } else if (b.x > CANVAS_W - 22 - b.radius) {
          b.x = CANVAS_W - 22 - b.radius;
          b.vx = -Math.abs(b.vx) * 0.65;
        }

        // Peg collisions
        for (const p of pegs) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const dist = Math.hypot(dx, dy);
          const minDist = b.radius + 5.2;
          if (dist < minDist && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = p.x + nx * minDist;
            b.y = p.y + ny * minDist;
            const dot = b.vx * nx + b.vy * ny;
            const bounce = 0.64;
            b.vx = (b.vx - 2 * dot * nx) * bounce + (Math.random() - 0.5) * 0.95;
            b.vy = Math.max(-2.6, (b.vy - 2 * dot * ny) * bounce);
            p.hitFlash = 1;

            if (soundRef.current) {
              gameSound.pinballBumper(Math.floor((p.y - 60) / 40) + 1);
            }
            for (let k = 0; k < 4; k++) {
              sparks.push({
                x: p.x,
                y: p.y,
                vx: (Math.random() - 0.5) * 3.2,
                vy: (Math.random() - 0.5) * 3.2,
                life: 1,
                color: '#FDE68A',
              });
            }
          }
        }

        // Land in bottom multiplier bucket
        if (b.y >= slotTop + 14) {
          b.settled = true;
          const relX = Math.max(0, Math.min(CANVAS_W - 33, b.x - 16));
          const slotIdx = Math.min(SLOTS.length - 1, Math.floor(relX / slotW));
          const slot = SLOTS[slotIdx];
          slotBounceRef.current[slotIdx] = 1;

          scoreRef.current += slot.points;
          setScore(scoreRef.current);
          setBestScore((prev) => Math.max(prev, scoreRef.current));
          setLastHitLabel(`${slot.label} (+${slot.points})`);

          if (soundRef.current) {
            if (slot.mult >= 5) gameSound.catchGolden();
            else if (slot.mult >= 2) gameSound.catchGood();
            else gameSound.coinClink();
          }

          for (let k = 0; k < (slot.mult >= 5 ? 18 : 9); k++) {
            sparks.push({
              x: 16 + slotIdx * slotW + slotW / 2,
              y: slotTop + 6,
              vx: (Math.random() - 0.5) * 5.2,
              vy: -Math.random() * 5.5 - 1,
              life: 1,
              color: slot.glow,
            });
          }

          // Check if round finished
          const anyActive = balls.some((other) => !other.settled);
          if (!anyActive && ballsLeftRef.current === 0) {
            setRoundDone(true);
            if (scoreRef.current >= minScoreToWin) {
              setShowFireworks(true);
              if (soundRef.current) gameSound.victoryFanfare();
            }
          }
        }
      }

      // Remove settled balls cleanly
      if (balls.length > 0) {
        ballsRef.current = balls.filter((b) => !b.settled);
      }

      // Update sparks
      for (const s of sparks) {
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life -= 0.04;
      }
      sparksRef.current = sparks.filter((s) => s.life > 0);

      // Render arena
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      grad.addColorStop(0, '#072417');
      grad.addColorStop(1, '#04140D');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle brass vertical rails
      ctx.strokeStyle = 'rgba(198,166,103,0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, CANVAS_W - 28, CANVAS_H - 24);

      // Drop aim rail + golden bean indicator
      ctx.strokeStyle = 'rgba(198,166,103,0.28)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(96, 34);
      ctx.lineTo(CANVAS_W - 96, 34);
      ctx.stroke();
      ctx.setLineDash([]);

      if (ballsLeftRef.current > 0) {
        const ax = dropXRef.current;
        ctx.save();
        ctx.fillStyle = '#C6A667';
        ctx.beginPath();
        ctx.arc(ax, 34, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Coffee bean crease
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ax - 3, 28);
        ctx.quadraticCurveTo(ax + 2, 34, ax - 3, 40);
        ctx.stroke();
        ctx.restore();
      }

      // Pegs
      for (const p of pegs) {
        if (p.hitFlash > 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 11 + (1 - p.hitFlash) * 5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(253, 230, 138, ${p.hitFlash * 0.35})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = p.hitFlash > 0.2 ? '#FEF3C7' : '#C6A667';
        ctx.fill();
      }

      // Multiplier Buckets
      for (let i = 0; i < SLOTS.length; i++) {
        const sl = SLOTS[i];
        const x = 16 + i * slotW + 2;
        const w = slotW - 4;
        const bounceY = slotBounceRef.current[i] * 5;
        ctx.save();
        ctx.fillStyle = sl.bg;
        ctx.beginPath();
        ctx.roundRect(x, slotTop + bounceY, w, 46, 8);
        ctx.fill();
        ctx.strokeStyle = slotBounceRef.current[i] > 0.1 ? '#FEF3C7' : 'rgba(198,166,103,0.45)';
        ctx.lineWidth = slotBounceRef.current[i] > 0.1 ? 2.2 : 1.2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 13px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sl.label, x + w / 2, slotTop + bounceY + 21);
        ctx.fillStyle = sl.glow;
        ctx.font = '700 9px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText(sl.sub, x + w / 2, slotTop + bounceY + 36);
        ctx.restore();
      }

      // Active Balls + Golden Trails
      for (const b of ballsRef.current) {
        for (let t = 0; t < b.trail.length; t++) {
          const tp = b.trail[t];
          const alpha = ((t + 1) / b.trail.length) * 0.32;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, b.radius * (0.4 + (t / b.trail.length) * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
          ctx.fill();
        }
        ctx.save();
        const bGrad = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.radius);
        bGrad.addColorStop(0, '#FEF9C3');
        bGrad.addColorStop(0.55, '#D97706');
        bGrad.addColorStop(1, '#78350F');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();
      }

      // Sparks
      for (const s of sparksRef.current) {
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [minScoreToWin]);

  // Keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setDropX((x) => Math.max(96, x - 20));
      } else if (e.key === 'ArrowRight') {
        setDropX((x) => Math.min(CANVAS_W - 96, x + 20));
      } else if (e.key === ' ' && ballsLeftRef.current > 0) {
        e.preventDefault();
        dropBall();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dropBall]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const x = Math.max(96, Math.min(CANVAS_W - 96, (e.clientX - rect.left) * scaleX));
    setDropX(x);
    dropXRef.current = x;
    if (e.type === 'pointerdown' && ballsLeftRef.current > 0) {
      dropBall(x);
    }
  };

  const handleClaimPrize = async (useExtra = false) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    try {
      const res = await onPlayReal(useExtra, Math.max(score, minScoreToWin));
      if (res?.ok) {
        setClaimedRound(true);
      }
    } finally {
      setClaiming(false);
    }
  };

  const handleDemoClaim = () => {
    if (rewards.length === 0) return;
    const pick = rewards[Math.floor(Math.random() * rewards.length)];
    onDemoResult(pick);
    setClaimedRound(true);
  };

  const canWin = score >= minScoreToWin;

  return (
    <div className="relative rounded-2xl bg-[#071E14] text-white border border-[#C6A667]/30 p-3 sm:p-4 space-y-3 overflow-hidden">
      <FireworksOverlay active={showFireworks} />

      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-3 text-xs">
          <div>
            <span className="text-white/60">{isVi ? 'Điểm lượt này' : 'Score'}: </span>
            <span className="font-mono font-extrabold text-sm text-[#FDE68A] tabular-nums">{score}</span>
          </div>
          <span className="text-white/25">·</span>
          <div>
            <span className="text-white/60">{isVi ? 'Mục tiêu quà' : 'Target'}: </span>
            <span className="font-mono font-bold text-emerald-300 tabular-nums">{minScoreToWin}</span>
          </div>
          <span className="text-white/25 hidden sm:inline">·</span>
          <div className="hidden sm:block">
            <span className="text-white/60">{isVi ? 'Kỷ lục' : 'Best'}: </span>
            <span className="font-mono font-bold text-white tabular-nums">{bestScore}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-[#C6A667] tabular-nums">
            {isVi ? `Còn ${ballsLeft}/${BALLS_PER_ROUND} hạt` : `${ballsLeft}/${BALLS_PER_ROUND} beans`}
          </span>
          {lastHitLabel && (
            <span className="text-xs font-mono font-bold text-emerald-300">{lastHitLabel}</span>
          )}
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? 'Mute' : 'Unmute'}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#C6A667]" /> : <VolumeX className="w-4 h-4 text-white/50" />}
          </button>
        </div>
      </div>

      {/* Plinko Physics Canvas */}
      <div className="flex flex-col items-center gap-3">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerMove={handleCanvasPointer}
          onPointerDown={handleCanvasPointer}
          className="w-full max-w-[460px] aspect-[460/440] rounded-xl border border-[#C6A667]/35 shadow-inner cursor-crosshair touch-none bg-[#04140D]"
        />

        {/* Controls */}
        <div className="w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDropX((x) => Math.max(96, x - 34))}
              className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              ◀
            </button>
            <button
              type="button"
              onClick={() => setDropX((x) => Math.min(CANVAS_W - 96, x + 34))}
              className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              ▶
            </button>
          </div>

          {!roundDone ? (
            <button
              type="button"
              disabled={ballsLeft <= 0}
              onClick={() => dropBall()}
              className="flex-1 min-w-[160px] h-11 px-4 rounded-xl bg-[#C6A667] hover:bg-[#d8b874] disabled:opacity-50 text-[#111111] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {isVi
                  ? `Thả Hạt Vàng (${ballsLeft})`
                  : `Drop Golden Bean (${ballsLeft})`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resetRound}
              className="flex-1 min-w-[160px] h-11 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isVi ? 'Chơi lượt mới' : 'Play Again'}</span>
            </button>
          )}
        </div>

        <p className="text-[11px] text-white/60 text-center">
          {isVi
            ? 'Chạm trực tiếp lên bảng Plinko hoặc nhấn Space để thả 5 hạt cà phê vàng vào ô nhân điểm x5!'
            : 'Tap anywhere on the Plinko board or press Space to drop 5 golden beans into the x5 jackpot slots!'}
        </p>

        {/* Reward Claim Strip when round done */}
        {roundDone && (
          <div className="w-full max-w-[460px] rounded-xl bg-[#0D2E20] border border-[#C6A667]/40 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#FDE68A]" />
                <span className="text-sm font-bold">
                  {canWin
                    ? isVi
                      ? `Xuất sắc! Đạt ${score} điểm — Đủ điều kiện mở quà!`
                      : `Awesome! ${score} pts — Eligible for prize draw!`
                    : isVi
                      ? `Đạt ${score}/${minScoreToWin} điểm — Thử lại để mở khóa quà!`
                      : `Scored ${score}/${minScoreToWin} pts — Try again to unlock prizes!`}
                </span>
              </div>
            </div>

            {canWin && !claimedRound && (
              <div className="flex flex-wrap gap-2">
                {isSignedIn ? (
                  remainingFreeToday > 0 ? (
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => handleClaimPrize(false)}
                      className="flex-1 h-10 px-4 rounded-lg bg-[#C6A667] hover:bg-[#d8b874] text-[#111111] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      <span>{claiming ? (isVi ? 'Đang rút quà...' : 'Claiming...') : isVi ? 'Nhận Quà Miễn Phí' : 'Claim Free Reward'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={claiming || userPoints < extraCost}
                      onClick={() => handleClaimPrize(true)}
                      className="flex-1 h-10 px-4 rounded-lg bg-[#C6A667] hover:bg-[#d8b874] disabled:opacity-50 text-[#111111] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-4 h-4" />
                      <span>{isVi ? `Đổi ${extraCost} điểm rút quà` : `Use ${extraCost} pts to Claim`}</span>
                    </button>
                  )
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onRequireLogin}
                      className="flex-1 h-10 px-4 rounded-lg bg-[#C6A667] hover:bg-[#d8b874] text-[#111111] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      <span>{isVi ? 'Đăng nhập nhận quà thật' : 'Sign In to Claim Prize'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoClaim}
                      className="h-10 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C6A667]" />
                      <span>{isVi ? 'Thử mở quà' : 'Demo Prize'}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
