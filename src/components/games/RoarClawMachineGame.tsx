import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Gift,
  Hand,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';

interface RoarClawMachineGameProps {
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

interface MascotCapsule {
  id: number;
  nameVi: string;
  nameEn: string;
  emoji: string;
  points: number;
  color: string;
  ring: string;
  x: number;
  y: number;
  radius: number;
  caught: boolean;
}

const W = 460;
const H = 390;
const FLOOR_Y = 332;
const CHUTE_X = 60;
const TOKENS_PER_ROUND = 4;

const MASCOT_TEMPLATES = [
  { nameVi: 'Báo Đen Reserve', nameEn: 'Black Panther', emoji: '🐆', points: 180, color: '#111827', ring: '#FDE68A' },
  { nameVi: 'Hổ Robusta Đậm', nameEn: 'Bold Tiger', emoji: '🐯', points: 120, color: '#9A3412', ring: '#FDBA74' },
  { nameVi: 'Sư Tử Phin Việt', nameEn: 'Heritage Lion', emoji: '🦁', points: 120, color: '#B45309', ring: '#FDE68A' },
  { nameVi: 'Đại Bàng Gold', nameEn: 'Golden Eagle', emoji: '🦅', points: 140, color: '#1E3A8A', ring: '#93C5FD' },
  { nameVi: 'Cáo Espresso', nameEn: 'Espresso Fox', emoji: '🦊', points: 100, color: '#C2410C', ring: '#FED7AA' },
  { nameVi: 'Sói Cao Nguyên', nameEn: 'Highland Wolf', emoji: '🐺', points: 100, color: '#334155', ring: '#CBD5E1' },
  { nameVi: 'Cú Đêm Arabica', nameEn: 'Arabica Owl', emoji: '🦉', points: 110, color: '#4C1D95', ring: '#DDD6FE' },
  { nameVi: 'Hộp Quà Reserve', nameEn: 'Reserve Gift Box', emoji: '🎁', points: 220, color: '#065F46', ring: '#FDE68A' },
];

function createCapsules(): MascotCapsule[] {
  const capsules: MascotCapsule[] = [];
  const shuffled = [...MASCOT_TEMPLATES].sort(() => Math.random() - 0.5);
  shuffled.forEach((tpl, idx) => {
    const row = idx < 4 ? 0 : 1;
    const col = idx % 4;
    const baseX = 140 + col * 76 + (row === 1 ? 26 : 0) + (Math.random() - 0.5) * 14;
    const baseY = row === 0 ? FLOOR_Y - 24 : FLOOR_Y - 64;
    capsules.push({
      id: idx + 1,
      ...tpl,
      x: Math.max(122, Math.min(W - 44, baseX)),
      y: baseY,
      radius: 24,
      caught: false,
    });
  });
  return capsules;
}

type ClawPhase = 'idle' | 'descending' | 'grabbing' | 'ascending' | 'returning' | 'releasing';

export const RoarClawMachineGame: React.FC<RoarClawMachineGameProps> = ({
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
  const minScoreToWin = config?.min_score_to_win ?? 220;
  const extraCost = config?.extra_play_cost_points ?? 20;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const capsulesRef = useRef<MascotCapsule[]>(createCapsules());
  const clawXRef = useRef<number>(250);
  const clawYRef = useRef<number>(62);
  const clawOpenRef = useRef<number>(1); // 1 = open, 0 = closed
  const phaseRef = useRef<ClawPhase>('idle');
  const moveDirRef = useRef<number>(0);
  const grabbedRef = useRef<MascotCapsule | null>(null);
  const timerRef = useRef<number>(0);

  const [tokensLeft, setTokensLeft] = useState<number>(TOKENS_PER_ROUND);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(Number(savedProgress?.best_score || 0));
  const [caughtNames, setCaughtNames] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [roundDone, setRoundDone] = useState<boolean>(false);
  const [claimedRound, setClaimedRound] = useState<boolean>(false);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showFireworks, setShowFireworks] = useState<boolean>(false);

  const tokensRef = useRef(TOKENS_PER_ROUND);
  const scoreRef = useRef(0);
  const soundRef = useRef(true);
  const isViRef = useRef(isVi);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    isViRef.current = isVi;
  }, [isVi]);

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

  const triggerDrop = useCallback(() => {
    if (phaseRef.current !== 'idle' || tokensRef.current <= 0) return;
    tokensRef.current -= 1;
    setTokensLeft(tokensRef.current);
    phaseRef.current = 'descending';
    clawOpenRef.current = 1;
    grabbedRef.current = null;
    setStatusMsg('');
    if (soundRef.current) gameSound.pinballLaunch();
  }, []);

  const resetRound = useCallback(() => {
    capsulesRef.current = createCapsules();
    clawXRef.current = 250;
    clawYRef.current = 62;
    clawOpenRef.current = 1;
    phaseRef.current = 'idle';
    grabbedRef.current = null;
    tokensRef.current = TOKENS_PER_ROUND;
    scoreRef.current = 0;
    setTokensLeft(TOKENS_PER_ROUND);
    setScore(0);
    setCaughtNames([]);
    setStatusMsg('');
    setRoundDone(false);
    setClaimedRound(false);
    setShowFireworks(false);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveDirRef.current = -1;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveDirRef.current = 1;
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        triggerDrop();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'A', 'd', 'D'].includes(e.key)) {
        moveDirRef.current = 0;
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [triggerDrop]);

  // 60fps Claw Physics & Canvas Render
  useEffect(() => {
    let rafId = 0;

    const frame = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const phase = phaseRef.current;
      if (phase === 'idle') {
        if (moveDirRef.current !== 0) {
          clawXRef.current = Math.max(115, Math.min(W - 44, clawXRef.current + moveDirRef.current * 4.2));
        }
      } else if (phase === 'descending') {
        clawYRef.current += 4.5;
        // Check contact with capsules
        let hit: MascotCapsule | null = null;
        for (const c of capsulesRef.current) {
          if (c.caught) continue;
          const dist = Math.hypot(clawXRef.current - c.x, clawYRef.current + 26 - c.y);
          if (dist < c.radius + 14) {
            hit = c;
            break;
          }
        }
        if (hit || clawYRef.current >= FLOOR_Y - 38) {
          phaseRef.current = 'grabbing';
          timerRef.current = 18;
          if (hit) {
            const dx = Math.abs(clawXRef.current - hit.x);
            const grabChance = dx < 12 ? 0.94 : dx < 22 ? 0.72 : 0.35;
            if (Math.random() <= grabChance) {
              grabbedRef.current = hit;
              if (soundRef.current) gameSound.catchGood();
            } else {
              if (soundRef.current) gameSound.cubeBlocked();
            }
          }
        }
      } else if (phase === 'grabbing') {
        clawOpenRef.current = Math.max(0.15, clawOpenRef.current - 0.08);
        timerRef.current -= 1;
        if (timerRef.current <= 0) {
          phaseRef.current = 'ascending';
        }
      } else if (phase === 'ascending') {
        clawYRef.current -= 3.6;
        if (grabbedRef.current) {
          grabbedRef.current.x = clawXRef.current;
          grabbedRef.current.y = clawYRef.current + 30;
        }
        if (clawYRef.current <= 62) {
          clawYRef.current = 62;
          phaseRef.current = grabbedRef.current ? 'returning' : 'releasing';
          timerRef.current = 12;
        }
      } else if (phase === 'returning') {
        const diff = CHUTE_X - clawXRef.current;
        if (Math.abs(diff) <= 4.5) {
          clawXRef.current = CHUTE_X;
          phaseRef.current = 'releasing';
          timerRef.current = 18;
        } else {
          clawXRef.current += Math.sign(diff) * 4.5;
        }
        if (grabbedRef.current) {
          grabbedRef.current.x = clawXRef.current;
          grabbedRef.current.y = clawYRef.current + 30;
        }
      } else if (phase === 'releasing') {
        clawOpenRef.current = Math.min(1, clawOpenRef.current + 0.12);
        if (grabbedRef.current) {
          const item = grabbedRef.current;
          item.caught = true;
          grabbedRef.current = null;
          scoreRef.current += item.points;
          setScore(scoreRef.current);
          setBestScore((prev) => Math.max(prev, scoreRef.current));
          const label = isViRef.current ? item.nameVi : item.nameEn;
          setCaughtNames((prev) => [...prev, `${item.emoji} ${label} (+${item.points})`]);
          setStatusMsg(isViRef.current ? `Gắp trúng ${label} (+${item.points})!` : `Caught ${label} (+${item.points})!`);
          if (soundRef.current) gameSound.catchGolden();
        }
        timerRef.current -= 1;
        if (timerRef.current <= 0) {
          phaseRef.current = 'idle';
          if (clawXRef.current < 115) clawXRef.current = 240;
          if (tokensRef.current <= 0 || capsulesRef.current.every((c) => c.caught)) {
            setRoundDone(true);
            if (scoreRef.current >= minScoreToWin) {
              setShowFireworks(true);
              if (soundRef.current) gameSound.victoryFanfare();
            }
          }
        }
      }

      // Draw arcade cabinet background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07271A');
      bg.addColorStop(1, '#04120C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Top gantry rail
      ctx.fillStyle = '#133C29';
      ctx.fillRect(14, 18, W - 28, 16);
      ctx.strokeStyle = '#C6A667';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 18, W - 28, 16);

      // Prize Chute (left side)
      ctx.fillStyle = 'rgba(198,166,103,0.12)';
      ctx.fillRect(18, FLOOR_Y - 82, 86, 86);
      ctx.strokeStyle = '#C6A667';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, FLOOR_Y - 82, 86, 86);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isViRef.current ? 'CỬA NHẬN QUÀ' : 'PRIZE CHUTE', 61, FLOOR_Y - 40);

      // Cabinet floor
      ctx.fillStyle = '#0F3323';
      ctx.fillRect(104, FLOOR_Y, W - 118, 42);
      ctx.strokeStyle = 'rgba(198,166,103,0.4)';
      ctx.beginPath();
      ctx.moveTo(104, FLOOR_Y);
      ctx.lineTo(W - 14, FLOOR_Y);
      ctx.stroke();

      // Aim drop guide when idle
      if (phaseRef.current === 'idle' && tokensRef.current > 0) {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(clawXRef.current, clawYRef.current + 28);
        ctx.lineTo(clawXRef.current, FLOOR_Y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Capsules (7 Personalities + Reserve Gift Box)
      for (const c of capsulesRef.current) {
        if (c.caught) continue;
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.fillStyle = c.color;
        ctx.fill();
        ctx.strokeStyle = c.ring;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Gloss highlight
        ctx.beginPath();
        ctx.arc(c.x - 7, c.y - 8, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fill();

        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.emoji, c.x, c.y - 1);

        ctx.font = '700 9px ui-monospace, monospace';
        ctx.fillStyle = '#FEF3C7';
        ctx.fillText(`+${c.points}`, c.x, c.y + 16);
        ctx.restore();
      }

      // Motorized Cable + Claw Trolley
      const cx = clawXRef.current;
      const cy = clawYRef.current;

      ctx.fillStyle = '#C6A667';
      ctx.fillRect(cx - 18, 16, 36, 20);
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 18, 16, 36, 20);

      // Steel cable
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, 36);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Claw hub + 2 articulated pincers
      ctx.fillStyle = '#C6A667';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      const spread = 12 + clawOpenRef.current * 14;
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      // Left jaw
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 4);
      ctx.lineTo(cx - spread, cy + 20);
      ctx.lineTo(cx - spread * 0.45, cy + 34);
      ctx.stroke();
      // Right jaw
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy + 4);
      ctx.lineTo(cx + spread, cy + 20);
      ctx.lineTo(cx + spread * 0.45, cy + 34);
      ctx.stroke();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [minScoreToWin]);

  const handleClaimPrize = async (useExtra = false) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    try {
      const res = await onPlayReal(useExtra, Math.max(score, minScoreToWin));
      if (res?.ok) setClaimedRound(true);
    } finally {
      setClaiming(false);
    }
  };

  const handleDemoClaim = () => {
    if (rewards.length === 0) return;
    onDemoResult(rewards[Math.floor(Math.random() * rewards.length)]);
    setClaimedRound(true);
  };

  const canWin = score >= minScoreToWin;

  return (
    <div className="relative rounded-2xl bg-[#071E14] text-white border border-[#C6A667]/30 p-3 sm:p-4 space-y-3 overflow-hidden">
      <FireworksOverlay active={showFireworks} />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-3 text-xs">
          <div>
            <span className="text-white/60">{isVi ? 'Điểm gắp' : 'Score'}: </span>
            <span className="font-mono font-extrabold text-sm text-[#FDE68A] tabular-nums">{score}</span>
          </div>
          <span className="text-white/25">·</span>
          <div>
            <span className="text-white/60">{isVi ? 'Mục tiêu' : 'Target'}: </span>
            <span className="font-mono font-bold text-emerald-300 tabular-nums">{minScoreToWin}</span>
          </div>
          <span className="text-white/25 hidden sm:inline">·</span>
          <div className="hidden sm:block">
            <span className="text-white/60">{isVi ? 'Kỷ lục' : 'Best'}: </span>
            <span className="font-mono font-bold tabular-nums">{bestScore}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-[#C6A667] tabular-nums">
            {isVi ? `${tokensLeft}/${TOKENS_PER_ROUND} xu` : `${tokensLeft}/${TOKENS_PER_ROUND} tokens`}
          </span>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#C6A667]" /> : <VolumeX className="w-4 h-4 text-white/50" />}
          </button>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full max-w-[460px] aspect-[460/390] rounded-xl border border-[#C6A667]/35 bg-[#04120C] touch-none"
        />

        {statusMsg && (
          <p className="text-xs font-bold text-[#FDE68A]">{statusMsg}</p>
        )}

        {/* Tactile Arcade Joystick Controls */}
        <div className="w-full max-w-[460px] flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => {
              moveDirRef.current = -1;
            }}
            onPointerUp={() => {
              moveDirRef.current = 0;
            }}
            onPointerLeave={() => {
              moveDirRef.current = 0;
            }}
            aria-label={isVi ? 'Di chuyển trái' : 'Move Left'}
            className="h-12 w-16 rounded-xl bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 inline-flex items-center justify-center cursor-pointer select-none touch-none"
          >
            <ChevronLeft className="w-6 h-6 text-[#FDE68A]" />
          </button>
          <button
            type="button"
            onPointerDown={() => {
              moveDirRef.current = 1;
            }}
            onPointerUp={() => {
              moveDirRef.current = 0;
            }}
            onPointerLeave={() => {
              moveDirRef.current = 0;
            }}
            aria-label={isVi ? 'Di chuyển phải' : 'Move Right'}
            className="h-12 w-16 rounded-xl bg-white/12 hover:bg-white/20 active:scale-95 border border-white/15 inline-flex items-center justify-center cursor-pointer select-none touch-none"
          >
            <ChevronRight className="w-6 h-6 text-[#FDE68A]" />
          </button>

          {!roundDone ? (
            <button
              type="button"
              disabled={tokensLeft <= 0}
              onClick={triggerDrop}
              className="flex-1 h-12 px-4 rounded-xl bg-[#C6A667] hover:bg-[#d8b874] disabled:opacity-50 text-[#111111] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
            >
              <Hand className="w-4 h-4" />
              <span>{isVi ? `THẢ CÀNG GẮP (${tokensLeft})` : `DROP CLAW (${tokensLeft})`}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={resetRound}
              className="flex-1 h-12 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isVi ? 'Nạp 4 xu chơi lại' : 'Insert 4 Tokens Again'}</span>
            </button>
          )}
        </div>

        {caughtNames.length > 0 && (
          <div className="w-full max-w-[460px] text-[11px] text-white/80 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[#C6A667] font-semibold">{isVi ? 'Đã gắp:' : 'Caught:'}</span>
            <span>{caughtNames.join(' · ')}</span>
          </div>
        )}

        {roundDone && (
          <div className="w-full max-w-[460px] rounded-xl bg-[#0D2E20] border border-[#C6A667]/40 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FDE68A]" />
              <span className="text-sm font-bold">
                {canWin
                  ? isVi
                    ? `Tuyệt đỉnh! Đạt ${score} điểm — Đủ điều kiện nhận quà!`
                    : `Great grab! ${score} pts — Prize draw unlocked!`
                  : isVi
                    ? `Đạt ${score}/${minScoreToWin} điểm — Thử căn chỉnh giữa bóng linh vật nhé!`
                    : `Scored ${score}/${minScoreToWin} pts — Aim dead-center to grab more!`}
              </span>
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
                      <span>{claiming ? (isVi ? 'Đang mở quà...' : 'Claiming...') : isVi ? 'Nhận Quà Miễn Phí' : 'Claim Free Reward'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={claiming || userPoints < extraCost}
                      onClick={() => handleClaimPrize(true)}
                      className="flex-1 h-10 px-4 rounded-lg bg-[#C6A667] hover:bg-[#d8b874] disabled:opacity-50 text-[#111111] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Coins className="w-4 h-4" />
                      <span>{isVi ? `Đổi ${extraCost} điểm mở quà` : `Use ${extraCost} pts to Claim`}</span>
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
