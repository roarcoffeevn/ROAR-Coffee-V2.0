import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Fuel,
  Gift,
  Music,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';
import {
  applyJuiceShake,
  createJuiceState,
  drawChillAtmosphere,
  drawJuiceOverlay,
  stepJuice,
  triggerPraise,
} from './roarGameJuice';

interface RoarMotorGameProps {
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

const W = 540;
const H = 340;

function terrainHeight(wx: number): number {
  const difficulty = Math.min(1.6, 0.75 + Math.max(0, wx) / 6500);
  return (
    235 +
    Math.sin(wx * 0.0042) * 34 * difficulty +
    Math.sin(wx * 0.0115 + 1.1) * 18 * difficulty +
    Math.cos(wx * 0.0021) * 24
  );
}

function terrainSlope(wx: number): number {
  const dx = 4;
  return Math.atan2(terrainHeight(wx + dx) - terrainHeight(wx - dx), dx * 2);
}

interface Pickup {
  id: number;
  x: number;
  kind: 'bean' | 'fuel' | 'gold';
  collected: boolean;
}

export const RoarMotorGame: React.FC<RoarMotorGameProps> = ({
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
  const isVi = lang !== 'en';
  const minScore = Number(config?.min_score_to_win || 350);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [distanceM, setDistanceM] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [bestScore, setBestScore] = useState(() => Math.max(0, savedProgress?.best_score || 0));
  const [muted, setMuted] = useState(gameSound.muted);
  const [bgmOn, setBgmOn] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [showFireworks, setShowFireworks] = useState(false);
  const [endReason, setEndReason] = useState<'fuel' | 'flip'>('fuel');

  const controlsRef = useRef({ gas: false, brake: false });
  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'ended',
    x: 100,
    y: 180,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    grounded: false,
    fuel: 100,
    score: 0,
    airRotation: 0,
    flips: 0,
    wheelSpin: 0,
    pickups: [] as Pickup[],
    nextPickupX: 260,
    pickupId: 1,
    juice: createJuiceState(W, H, 18),
    lastRevAt: 0,
  });

  const spawnPickupsUpTo = (limitX: number) => {
    const s = stateRef.current;
    while (s.nextPickupX < limitX) {
      const isFuel = s.pickupId % 9 === 0;
      const isGold = !isFuel && s.pickupId % 5 === 0;
      s.pickups.push({
        id: s.pickupId++,
        x: s.nextPickupX,
        kind: isFuel ? 'fuel' : isGold ? 'gold' : 'bean',
        collected: false,
      });
      s.nextPickupX += isFuel ? 190 : 120 + Math.random() * 55;
    }
  };

  const resetRun = useCallback(() => {
    const s = stateRef.current;
    s.phase = 'playing';
    s.x = 110;
    s.y = terrainHeight(110) - 28;
    s.vx = 0;
    s.vy = 0;
    s.angle = terrainSlope(110);
    s.angVel = 0;
    s.grounded = true;
    s.fuel = 100;
    s.score = 0;
    s.airRotation = 0;
    s.flips = 0;
    s.wheelSpin = 0;
    s.pickups = [];
    s.nextPickupX = 250;
    s.pickupId = 1;
    s.juice = createJuiceState(W, H, 18);
    spawnPickupsUpTo(2600);
    setPhase('playing');
    setScore(0);
    setDistanceM(0);
    setFuel(100);
    setClaimMessage(null);
    setShowFireworks(false);
    gameSound.motorRev();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') controlsRef.current.gas = true;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') controlsRef.current.brake = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') controlsRef.current.gas = false;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') controlsRef.current.brake = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (gameSound.getActiveBgmTrack() === 'motor') gameSound.stopGameBgm();
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let hudCounter = 0;
    spawnPickupsUpTo(2200);

    const loop = () => {
      const s = stateRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      stepJuice(s.juice, W, H);

      if (s.phase === 'playing') {
        const { gas, brake } = controlsRef.current;
        const groundY = terrainHeight(s.x);
        const slope = terrainSlope(s.x);

        // Physics step
        s.vy += 0.36; // gentle highland gravity
        if (s.grounded) {
          if (gas && s.fuel > 0) {
            s.vx += Math.cos(slope) * 0.34;
            s.fuel = Math.max(0, s.fuel - 0.11);
            if (performance.now() - s.lastRevAt > 360) {
              s.lastRevAt = performance.now();
              gameSound.motorRev();
            }
          }
          if (brake) {
            s.vx -= 0.28;
          }
          // Slope acceleration + rolling drag
          s.vx += Math.sin(slope) * 0.24;
          s.vx *= 0.985;
          s.vx = Math.max(-4.5, Math.min(11.5, s.vx));
          s.angle += (slope - s.angle) * 0.22;
          s.angVel *= 0.7;
          s.airRotation = 0;
        } else {
          // Mid-air tilt control for stylish flips!
          if (gas) s.angVel -= 0.008;
          if (brake) s.angVel += 0.008;
          s.angVel = Math.max(-0.14, Math.min(0.14, s.angVel * 0.96));
          s.angle += s.angVel;
          s.airRotation += Math.abs(s.angVel);
          if (s.airRotation >= Math.PI * 1.75) {
            s.airRotation = 0;
            s.flips += 1;
            s.score += 120;
            gameSound.motorFlip();
            triggerPraise(s.juice, 'FLIP +120!', W * 0.42, 120, 'gold');
          }
        }

        s.fuel = Math.max(0, s.fuel - 0.045);
        s.x = Math.max(60, s.x + s.vx);
        s.y += s.vy;
        s.wheelSpin += s.vx * 0.12;

        const newGroundY = terrainHeight(s.x);
        if (s.y >= newGroundY - 22) {
          // Check upside-down crash
          const normAngle = Math.atan2(Math.sin(s.angle), Math.cos(s.angle));
          if (!s.grounded && Math.abs(normAngle) > 2.25) {
            s.phase = 'ended';
            setEndReason('flip');
            setPhase('ended');
            gameSound.gameOver();
            const finalScore = Math.round(s.score + Math.max(0, s.x - 110) * 0.15);
            s.score = finalScore;
            setScore(finalScore);
            if (finalScore > bestScore) {
              setBestScore(finalScore);
              onSaveProgress?.({ currentLevel: 1, maxLevel: Math.max(1, Math.floor(finalScore / 200)), bestScore: finalScore });
            }
          } else {
            s.y = newGroundY - 22;
            if (s.vy > 3.5) s.vy = -s.vy * 0.14;
            else s.vy = 0;
            s.grounded = true;
          }
        } else {
          s.grounded = false;
        }

        // Collect pickups
        spawnPickupsUpTo(s.x + 1200);
        for (const p of s.pickups) {
          if (p.collected) continue;
          const py = terrainHeight(p.x) - 26;
          if (Math.hypot(p.x - s.x, py - s.y) < 34) {
            p.collected = true;
            if (p.kind === 'fuel') {
              s.fuel = Math.min(100, s.fuel + 42);
              s.score += 35;
              gameSound.motorFuel();
              triggerPraise(s.juice, '+FUEL!', W * 0.42, 110, 'emerald');
            } else if (p.kind === 'gold') {
              s.score += 65;
              gameSound.catchGolden();
              triggerPraise(s.juice, '+65', W * 0.42, 115, 'gold');
            } else {
              s.score += 20;
              gameSound.catchGood();
            }
          }
        }

        if (s.fuel <= 0 && Math.abs(s.vx) < 0.35 && s.grounded) {
          s.phase = 'ended';
          setEndReason('fuel');
          setPhase('ended');
          const finalScore = Math.round(s.score + Math.max(0, s.x - 110) * 0.15);
          s.score = finalScore;
          setScore(finalScore);
          if (finalScore >= minScore) {
            setShowFireworks(true);
            gameSound.victoryFanfare();
          } else {
            gameSound.gameOver();
          }
          if (finalScore > bestScore) {
            setBestScore(finalScore);
            onSaveProgress?.({ currentLevel: 1, maxLevel: Math.max(1, Math.floor(finalScore / 200)), bestScore: finalScore });
          }
        }

        hudCounter++;
        if (hudCounter % 5 === 0) {
          const dist = Math.max(0, Math.round((s.x - 110) / 8));
          setDistanceM(dist);
          setScore(Math.round(s.score + Math.max(0, s.x - 110) * 0.15));
          setFuel(Math.round(s.fuel));
        }
      }

      if (ctx) {
        ctx.save();
        applyJuiceShake(ctx, s.juice, W, H);

        // Golden-hour misty highland sky gradient
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#0B3022');
        sky.addColorStop(0.55, '#1D5B3E');
        sky.addColorStop(1, '#E6B87A');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Warm Highland Sun
        const sunGrad = ctx.createRadialGradient(W * 0.78, 76, 8, W * 0.78, 76, 86);
        sunGrad.addColorStop(0, 'rgba(254, 243, 199, 0.95)');
        sunGrad.addColorStop(0.4, 'rgba(251, 191, 36, 0.38)');
        sunGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, W, H);

        drawChillAtmosphere(ctx, s.juice, W, H);

        const camX = s.x - 150;

        // Parallax Distant Da Lat Hills
        ctx.fillStyle = 'rgba(10, 42, 28, 0.45)';
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let px = 0; px <= W; px += 18) {
          const wx = px + camX * 0.25;
          const hy = 165 + Math.sin(wx * 0.003) * 32 + Math.cos(wx * 0.007) * 14;
          ctx.lineTo(px, hy);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();

        // Basalt Earth + Lush Coffee Hill Turf
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let px = 0; px <= W; px += 8) {
          ctx.lineTo(px, terrainHeight(px + camX));
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        const soilGrad = ctx.createLinearGradient(0, 170, 0, H);
        soilGrad.addColorStop(0, '#5C3A21');
        soilGrad.addColorStop(1, '#2D1A0E');
        ctx.fillStyle = soilGrad;
        ctx.fill();

        // Lush Emerald Grass Ridge Line
        ctx.beginPath();
        for (let px = 0; px <= W; px += 8) {
          const py = terrainHeight(px + camX);
          if (px === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 7;
        ctx.stroke();

        // Draw Pickups
        for (const p of s.pickups) {
          if (p.collected) continue;
          const sx = p.x - camX;
          if (sx < -30 || sx > W + 30) continue;
          const sy = terrainHeight(p.x) - 26 + Math.sin(performance.now() * 0.005 + p.id) * 4;
          ctx.save();
          ctx.translate(sx, sy);
          if (p.kind === 'fuel') {
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.roundRect(-12, -14, 24, 26, 5);
            ctx.fill();
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⛽', 0, 4);
          } else {
            ctx.fillStyle = p.kind === 'gold' ? '#FACC15' : '#D97706';
            ctx.beginPath();
            ctx.arc(0, 0, p.kind === 'gold' ? 12 : 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FEF9C3';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#451A03';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(p.kind === 'gold' ? '★' : '☕', 0, 4);
          }
          ctx.restore();
        }

        // Draw Cozy ROAR Coffee Delivery Van
        const carScreenX = s.x - camX;
        const carScreenY = s.y;
        ctx.save();
        ctx.translate(carScreenX, carScreenY);
        ctx.rotate(s.angle);

        // Van body (ROAR Emerald & Warm Cream Roof)
        ctx.fillStyle = '#00552B';
        ctx.beginPath();
        ctx.roundRect(-28, -22, 56, 24, 7);
        ctx.fill();
        ctx.strokeStyle = '#C6A667';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cream cabin window
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.roundRect(4, -18, 18, 12, 3);
        ctx.fill();

        // Roof coffee cup emblem
        ctx.fillStyle = '#C6A667';
        ctx.fillRect(-20, -27, 26, 5);
        ctx.fillStyle = '#F8F5EF';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ROAR', -10, -7);

        // Front headlight glow
        ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
        ctx.beginPath();
        ctx.moveTo(28, -10);
        ctx.lineTo(72, -22);
        ctx.lineTo(72, 4);
        ctx.closePath();
        ctx.fill();

        // Wheels
        for (const wx of [-17, 17]) {
          ctx.save();
          ctx.translate(wx, 5);
          ctx.rotate(s.wheelSpin);
          ctx.fillStyle = '#18181B';
          ctx.beginPath();
          ctx.arc(0, 0, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#C6A667';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-5, 0);
          ctx.lineTo(5, 0);
          ctx.moveTo(0, -5);
          ctx.lineTo(0, 5);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        drawJuiceOverlay(ctx, s.juice, W, H);
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [bestScore, minScore, onSaveProgress]);

  const handleClaimReward = async (useExtra: boolean) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    setClaimMessage(null);
    try {
      const res = await onPlayReal(useExtra, score);
      if (res?.won) {
        setShowFireworks(true);
        gameSound.victoryFanfare();
      } else if (res?.error) {
        setClaimMessage(res.error);
      }
    } catch (e: any) {
      setClaimMessage(e?.message || (isVi ? 'Không thể nhận quà lúc này.' : 'Unable to claim reward.'));
    } finally {
      setClaiming(false);
    }
  };

  const handleDemoSpin = () => {
    const activeRewards = rewards.filter((r) => r.active);
    if (!activeRewards.length) return;
    gameSound.victoryFanfare();
    onDemoResult(activeRewards[Math.floor(Math.random() * activeRewards.length)]);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#0A2519] text-[#F8F5EF] border border-[#C6A667]/30 shadow-lg">
      <FireworksOverlay active={showFireworks} />

      {/* Top HUD */}
      <div className="px-4 py-2.5 bg-black/30 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[#FDE68A]">
            <Trophy className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{score.toLocaleString()}</span>
            <span className="text-white/55 font-normal">/ {minScore}</span>
          </span>
          <span className="font-mono text-emerald-200 font-semibold">{distanceM}m</span>
          <div className="flex items-center gap-1.5">
            <Fuel className={`w-3.5 h-3.5 ${fuel < 25 ? 'text-red-400 animate-pulse' : 'text-amber-300'}`} />
            <div className="w-20 h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full transition-all ${fuel < 25 ? 'bg-red-500' : 'bg-emerald-400'}`}
                style={{ width: `${fuel}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const on = gameSound.toggleGameBgm('motor');
              setBgmOn(on);
              setMuted(gameSound.muted);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
              bgmOn ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A]' : 'bg-white/10 text-white border-white/15'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{isVi ? 'Nhạc Roadtrip' : 'Roadtrip BGM'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              gameSound.muted = !muted;
              setMuted(!muted);
              if (!muted) {
                gameSound.stopGameBgm();
                setBgmOn(false);
              }
            }}
            className="w-8 h-7 rounded-lg bg-white/10 border border-white/15 inline-flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative w-full aspect-[540/340] max-h-[380px] mx-auto bg-[#0B3022] select-none">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-[#071E14]/82 backdrop-blur-[2px] flex flex-col items-center justify-center p-5 text-center space-y-3">
            <Flame className="w-9 h-9 text-[#FDE68A]" />
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#FDE68A]">
              {isVi ? 'ROAR Lái Xe Cao Nguyên · Hill Climb Coffee' : 'ROAR Highland Hill Climb'}
            </h3>
            <p className="text-xs sm:text-sm text-white/80 max-w-md">
              {isVi
                ? 'Lái xe giao cà phê ROAR vượt đồi Tây Nguyên, gom hạt vàng, tiếp nhiên liệu ⛽ và nhào lộn trên không nhận +120 điểm Flip!'
                : 'Drive the ROAR coffee van across misty highland hills, grab golden beans & fuel cans, and land air flips for +120 bonus!'}
            </p>
            <button
              type="button"
              onClick={resetRun}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C6A667] hover:bg-[#D9BA7B] text-[#111111] font-extrabold text-sm cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isVi ? 'Xuất phát ngay' : 'Start Drive'}</span>
            </button>
          </div>
        )}

        {phase === 'ended' && (
          <div className="absolute inset-0 bg-[#071E14]/90 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center space-y-3">
            <Trophy className="w-9 h-9 text-[#FDE68A]" />
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#FDE68A]">
              {endReason === 'flip'
                ? isVi
                  ? 'Xe lật giữa đồi cà phê!'
                  : 'Van Flipped on the Hills!'
                : isVi
                ? 'Hết nhiên liệu hành trình!'
                : 'Out of Fuel!'}
            </h3>
            <p className="text-sm text-emerald-200 font-semibold">
              {isVi
                ? `Điểm: ${score.toLocaleString()} · Quãng đường: ${distanceM}m · Kỷ lục: ${bestScore.toLocaleString()}`
                : `Score: ${score.toLocaleString()} · Distance: ${distanceM}m · Best: ${bestScore.toLocaleString()}`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={resetRun}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6A667] text-[#111111] text-xs font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isVi ? 'Chạy lại' : 'Drive Again'}</span>
              </button>
              {score >= minScore && (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={() => handleClaimReward(remainingFreeToday <= 0)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-[#071E14] text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>{isSignedIn ? (isVi ? 'Nhận quà thật' : 'Claim Reward') : isVi ? 'Đăng nhập nhận quà' : 'Sign in'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDemoSpin}
                className="px-3.5 py-2 rounded-xl border border-white/25 text-xs font-semibold hover:bg-white/10 cursor-pointer"
              >
                {isVi ? 'Mở quà Demo' : 'Demo Prize'}
              </button>
            </div>
            {claimMessage && <p className="text-xs text-amber-300">{claimMessage}</p>}
          </div>
        )}
      </div>

      {/* Tactile Pedal Controls for Mobile & Desktop */}
      <div className="p-3 bg-black/30 border-t border-white/10 flex items-center justify-between gap-3">
        <button
          type="button"
          onPointerDown={() => {
            controlsRef.current.brake = true;
          }}
          onPointerUp={() => {
            controlsRef.current.brake = false;
          }}
          onPointerLeave={() => {
            controlsRef.current.brake = false;
          }}
          className="flex-1 py-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 active:scale-95 border border-red-400/40 text-red-100 font-extrabold text-xs sm:text-sm cursor-pointer select-none transition"
        >
          ◀ {isVi ? 'PHANH / LÙI (A / ←)' : 'BRAKE / TILT (A / ←)'}
        </button>
        <div className="hidden sm:block text-[11px] text-white/60 text-center px-2">
          {isVi ? 'Giữ nút hoặc phím mũi tên' : 'Hold pedals or Arrow keys'}
          {isSignedIn && ` · ${userPoints.toLocaleString()} pts`}
        </div>
        <button
          type="button"
          onPointerDown={() => {
            controlsRef.current.gas = true;
          }}
          onPointerUp={() => {
            controlsRef.current.gas = false;
          }}
          onPointerLeave={() => {
            controlsRef.current.gas = false;
          }}
          className="flex-1 py-3 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 active:scale-95 border border-emerald-400/50 text-emerald-100 font-extrabold text-xs sm:text-sm cursor-pointer select-none transition"
        >
          {isVi ? 'TĂNG GA (D / →)' : 'GAS / FLIP (D / →)'} ▶
        </button>
      </div>
    </div>
  );
};
