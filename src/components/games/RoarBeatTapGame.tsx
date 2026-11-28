import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Coins,
  Flame,
  Gift,
  Music,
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

interface RoarBeatTapGameProps {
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

interface BeatNote {
  id: number;
  lane: number; // 0..3 => R O A R
  y: number;
  hit: boolean;
  missed: boolean;
  isGolden: boolean;
}

const W = 440;
const H = 370;
const HIT_Y = 306;
const ROUND_SECONDS = 30;
const LANE_LABELS = ['R', 'O', 'A', 'R'];
const LANE_KEYS = ['d', 'f', 'j', 'k'];
const LANE_COLORS = ['#10B981', '#F59E0B', '#D97706', '#C6A667'];

export const RoarBeatTapGame: React.FC<RoarBeatTapGameProps> = ({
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
  const minScoreToWin = config?.min_score_to_win ?? 400;
  const extraCost = config?.extra_play_cost_points ?? 20;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const notesRef = useRef<BeatNote[]>([]);
  const laneFlashRef = useRef<number[]>([0, 0, 0, 0]);
  const nextIdRef = useRef(1);
  const lastSpawnRef = useRef(0);
  const startTimeRef = useRef(0);

  const [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(ROUND_SECONDS);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(Number(savedProgress?.best_score || 0));
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [judgeText, setJudgeText] = useState<string>('');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [claimedRound, setClaimedRound] = useState<boolean>(false);
  const [showFireworks, setShowFireworks] = useState<boolean>(false);

  const phaseRef = useRef<'ready' | 'playing' | 'finished'>('ready');
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const soundRef = useRef(true);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (score > 0 || bestScore > 0) {
      onSaveProgress?.({
        currentLevel: 1,
        maxLevel: 1,
        bestScore: Math.max(bestScore, score),
        stateJson: { bestScore: Math.max(bestScore, score), maxCombo },
      });
    }
  }, [score, bestScore, maxCombo, onSaveProgress]);

  const startGame = useCallback(() => {
    notesRef.current = [];
    laneFlashRef.current = [0, 0, 0, 0];
    scoreRef.current = 0;
    comboRef.current = 0;
    startTimeRef.current = performance.now();
    lastSpawnRef.current = performance.now();
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setTimeLeft(ROUND_SECONDS);
    setJudgeText('');
    setClaimedRound(false);
    setShowFireworks(false);
    setPhase('playing');
    if (soundRef.current) gameSound.dojoGong();
  }, []);

  const hitLane = useCallback((lane: number) => {
    if (phaseRef.current !== 'playing') return;
    laneFlashRef.current[lane] = 1;

    // Find closest unhit note in this lane near HIT_Y
    let bestNote: BeatNote | null = null;
    let bestDist = Infinity;
    for (const n of notesRef.current) {
      if (n.hit || n.missed || n.lane !== lane) continue;
      const dist = Math.abs(n.y - HIT_Y);
      if (dist < bestDist) {
        bestDist = dist;
        bestNote = n;
      }
    }

    if (bestNote && bestDist <= 56) {
      bestNote.hit = true;
      const isPerfect = bestDist <= 24;
      comboRef.current += 1;
      setCombo(comboRef.current);
      setMaxCombo((m) => Math.max(m, comboRef.current));

      const mult = comboRef.current >= 12 ? 3 : comboRef.current >= 6 ? 2 : 1;
      const basePts = (isPerfect ? 40 : 22) * (bestNote.isGolden ? 1.5 : 1);
      const pts = Math.round(basePts * mult);
      scoreRef.current += pts;
      setScore(scoreRef.current);
      setBestScore((b) => Math.max(b, scoreRef.current));
      setJudgeText(isPerfect ? `PERFECT! +${pts}` : `GOOD +${pts}`);

      if (soundRef.current) {
        gameSound.stackPerfect(Math.min(8, comboRef.current));
      }
    } else {
      comboRef.current = 0;
      setCombo(0);
      setJudgeText(isVi ? 'Lỡ nhịp!' : 'Miss!');
      if (soundRef.current) gameSound.wordWrong();
    }
  }, [isVi]);

  // Keyboard bindings (D, F, J, K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      const idx = LANE_KEYS.indexOf(e.key.toLowerCase());
      if (idx !== -1) {
        e.preventDefault();
        hitLane(idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hitLane]);

  // 60fps rhythm loop
  useEffect(() => {
    let rafId = 0;
    const laneW = W / 4;

    const frame = (now: number) => {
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

      if (phaseRef.current === 'playing') {
        const elapsed = (now - startTimeRef.current) / 1000;
        const remain = Math.max(0, ROUND_SECONDS - elapsed);
        setTimeLeft(Math.ceil(remain));

        if (remain <= 0) {
          phaseRef.current = 'finished';
          setPhase('finished');
          if (scoreRef.current >= minScoreToWin) {
            setShowFireworks(true);
            if (soundRef.current) gameSound.victoryFanfare();
          } else if (soundRef.current) {
            gameSound.gameOver();
          }
        } else {
          const spawnInterval = Math.max(320, 540 - elapsed * 6.5);
          if (now - lastSpawnRef.current >= spawnInterval) {
            lastSpawnRef.current = now;
            const lane = Math.floor(Math.random() * 4);
            notesRef.current.push({
              id: nextIdRef.current++,
              lane,
              y: -26,
              hit: false,
              missed: false,
              isGolden: Math.random() < 0.22,
            });
          }

          const speed = 4.1 + elapsed * 0.065;
          for (const n of notesRef.current) {
            if (n.hit) continue;
            n.y += speed;
            if (!n.missed && n.y > HIT_Y + 52) {
              n.missed = true;
              comboRef.current = 0;
              setCombo(0);
            }
          }
          notesRef.current = notesRef.current.filter((n) => !n.hit && n.y < H + 40);
        }
      }

      for (let i = 0; i < 4; i++) {
        if (laneFlashRef.current[i] > 0) {
          laneFlashRef.current[i] = Math.max(0, laneFlashRef.current[i] - 0.08);
        }
      }

      // Render highway
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#051A11');
      bg.addColorStop(1, '#092B1D');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Lane columns + flash beams
      for (let i = 0; i < 4; i++) {
        const lx = i * laneW;
        if (laneFlashRef.current[i] > 0) {
          const beam = ctx.createLinearGradient(0, HIT_Y - 120, 0, H);
          beam.addColorStop(0, 'rgba(198,166,103,0)');
          beam.addColorStop(1, `rgba(253, 230, 138, ${laneFlashRef.current[i] * 0.35})`);
          ctx.fillStyle = beam;
          ctx.fillRect(lx, 0, laneW, H);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, H);
        ctx.stroke();
      }

      // Hit line
      ctx.fillStyle = 'rgba(198, 166, 103, 0.18)';
      ctx.fillRect(0, HIT_Y - 22, W, 44);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, HIT_Y);
      ctx.lineTo(W, HIT_Y);
      ctx.stroke();

      // Target circles
      for (let i = 0; i < 4; i++) {
        const cx = i * laneW + laneW / 2;
        ctx.beginPath();
        ctx.arc(cx, HIT_Y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = laneFlashRef.current[i] > 0.1 ? '#FEF3C7' : 'rgba(198,166,103,0.65)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#FDE68A';
        ctx.font = '900 16px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(LANE_LABELS[i], cx, HIT_Y);
      }

      // Falling coffee beat notes
      for (const n of notesRef.current) {
        if (n.hit) continue;
        const cx = n.lane * laneW + laneW / 2;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cx - 28, n.y - 16, 56, 32, 12);
        ctx.fillStyle = n.isGolden ? '#F59E0B' : LANE_COLORS[n.lane];
        ctx.fill();
        ctx.strokeStyle = n.isGolden ? '#FEF9C3' : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#111111';
        ctx.font = '900 13px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.isGolden ? '★' : '☕', cx, n.y + 1);
        ctx.restore();
      }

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

      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-3 text-xs">
          <div>
            <span className="text-white/60">{isVi ? 'Điểm' : 'Score'}: </span>
            <span className="font-mono font-extrabold text-sm text-[#FDE68A] tabular-nums">{score}</span>
          </div>
          <span className="text-white/25">·</span>
          <div>
            <span className="text-white/60">Combo: </span>
            <span className={`font-mono font-extrabold tabular-nums ${combo >= 6 ? 'text-amber-300' : 'text-emerald-300'}`}>
              x{combo}
            </span>
          </div>
          <span className="text-white/25">·</span>
          <span className="font-mono font-bold text-white tabular-nums">{timeLeft}s</span>
        </div>
        <div className="flex items-center gap-2">
          {judgeText && <span className="text-xs font-extrabold text-[#FDE68A]">{judgeText}</span>}
          {combo >= 10 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-amber-300">
              <Flame className="w-3.5 h-3.5" /> FEVER
            </span>
          )}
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
        <div className="relative w-full max-w-[440px]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerDown={(e) => {
              if (phase !== 'playing') return;
              const rect = e.currentTarget.getBoundingClientRect();
              const lane = Math.min(3, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 4)));
              hitLane(lane);
            }}
            className="w-full aspect-[440/370] rounded-xl border border-[#C6A667]/35 bg-[#051A11] touch-none cursor-pointer"
          />

          {phase === 'ready' && (
            <div className="absolute inset-0 rounded-xl bg-black/55 flex flex-col items-center justify-center gap-3 p-4 text-center">
              <Music className="w-10 h-10 text-[#FDE68A]" />
              <div className="space-y-1">
                <p className="text-base font-extrabold">
                  {isVi ? 'Bắt Nhịp Rang Xay · R – O – A – R' : 'ROAR Beat Tap · R – O – A – R'}
                </p>
                <p className="text-xs text-white/75 max-w-xs">
                  {isVi
                    ? `Chạm đúng 4 làn R · O · A · R (hoặc phím D, F, J, K) khi hạt rơi qua vạch vàng. Đạt ${minScoreToWin} điểm trong 30 giây để mở quà!`
                    : `Tap lanes R · O · A · R (or keys D, F, J, K) as beans cross the golden line. Score ${minScoreToWin} in 30s to unlock prizes!`}
                </p>
              </div>
              <button
                type="button"
                onClick={startGame}
                className="h-11 px-6 rounded-xl bg-[#C6A667] hover:bg-[#d8b874] text-[#111111] font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isVi ? 'Bắt đầu ngay' : 'Start Beat'}</span>
              </button>
            </div>
          )}
        </div>

        {/* 4 Responsive Touch Pads */}
        <div className="w-full max-w-[440px] grid grid-cols-4 gap-2">
          {LANE_LABELS.map((lbl, idx) => (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'playing'}
              onPointerDown={(e) => {
                e.preventDefault();
                hitLane(idx);
              }}
              className="h-14 rounded-xl bg-[#0E3122] hover:bg-[#144430] active:bg-[#C6A667] active:text-[#111111] disabled:opacity-50 border border-[#C6A667]/45 flex flex-col items-center justify-center cursor-pointer select-none touch-none transition-colors"
            >
              <span className="font-mono text-lg font-black leading-none">{lbl}</span>
              <span className="text-[10px] font-mono opacity-65 uppercase mt-0.5">{LANE_KEYS[idx]}</span>
            </button>
          ))}
        </div>

        {phase === 'finished' && (
          <div className="w-full max-w-[440px] rounded-xl bg-[#0D2E20] border border-[#C6A667]/40 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#FDE68A]" />
                <span className="text-sm font-bold">
                  {canWin
                    ? isVi
                      ? `Bùng nổ! ${score} điểm (Max Combo x${maxCombo})`
                      : `On Beat! ${score} pts (Max Combo x${maxCombo})`
                    : isVi
                      ? `Đạt ${score}/${minScoreToWin} điểm — Thử giữ chuỗi Combo x6 nhé!`
                      : `Scored ${score}/${minScoreToWin} pts — Build a x6 Combo for bonus points!`}
                </span>
              </div>
              <button
                type="button"
                onClick={startGame}
                className="h-9 px-3 rounded-lg bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isVi ? 'Chơi lại' : 'Replay'}</span>
              </button>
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
                      <span>{isVi ? `Đổi ${extraCost} điểm mở quà` : `Use ${extraCost} pts`}</span>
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
                      <span>{isVi ? 'Đăng nhập nhận quà thật' : 'Sign In to Claim'}</span>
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
