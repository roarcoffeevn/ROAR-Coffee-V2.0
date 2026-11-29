import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Fish,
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
import { createJuiceState, drawChillAtmosphere, drawJuiceOverlay, stepJuice, triggerPraise } from './roarGameJuice';

interface RoarFishGameProps {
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

interface CatchSpecies {
  id: string;
  nameVi: string;
  nameEn: string;
  emoji: string;
  points: number;
  rare: boolean;
  speed: number;
  color: string;
}

const SPECIES: CatchSpecies[] = [
  { id: 'carp', nameVi: 'Cá Chép Vàng Hồ Lắk', nameEn: 'Lak Lake Golden Carp', emoji: '🐟', points: 60, rare: false, speed: 1.0, color: '#F59E0B' },
  { id: 'trout', nameVi: 'Cá Hồi Suối Đà Lạt', nameEn: 'Da Lat Stream Trout', emoji: '🐠', points: 85, rare: false, speed: 1.25, color: '#38BDF8' },
  { id: 'catfish', nameVi: 'Cá Lăng Sông Sêrêpốk', nameEn: 'Serepok River Catfish', emoji: '🐡', points: 110, rare: false, speed: 1.4, color: '#34D399' },
  { id: 'koi', nameVi: 'Cá Koi Hoàng Kim', nameEn: 'Imperial Golden Koi', emoji: '🎏', points: 165, rare: true, speed: 1.65, color: '#FB7185' },
  { id: 'chest', nameVi: 'Rương Cà Phê Cổ ROAR', nameEn: 'Sunken ROAR Coffee Chest', emoji: '🧳', points: 240, rare: true, speed: 1.85, color: '#FDE68A' },
];

const W = 520;
const H = 340;

export const RoarFishGame: React.FC<RoarFishGameProps> = ({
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
  const minScore = Number(config?.min_score_to_win || 320);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'idle' | 'waiting' | 'reeling' | 'ended'>('ready');
  const [score, setScore] = useState(0);
  const [castsLeft, setCastsLeft] = useState(8);
  const [catches, setCatches] = useState<CatchSpecies[]>([]);
  const [lastCatch, setLastCatch] = useState<CatchSpecies | null>(null);
  const [bestScore, setBestScore] = useState(() => Math.max(0, savedProgress?.best_score || 0));
  const [muted, setMuted] = useState(gameSound.muted);
  const [bgmOn, setBgmOn] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [showFireworks, setShowFireworks] = useState(false);

  const holdingRef = useRef(false);
  const simRef = useRef({
    phase: 'ready' as 'ready' | 'idle' | 'waiting' | 'reeling' | 'ended',
    bobberX: 300,
    bobberY: 225,
    biteTimer: 0,
    fishPos: 50, // 0..100 inside vertical tension bar
    fishTarget: 50,
    fishVel: 0,
    barPos: 45, // 0..100 player green catch zone
    barVel: 0,
    catchProgress: 30, // 0..100
    activeFish: SPECIES[0],
    ripples: [] as Array<{ x: number; y: number; r: number; a: number }>,
    swimmers: Array.from({ length: 6 }, (_, i) => ({
      x: 80 + i * 75,
      y: 220 + (i % 3) * 32,
      vx: (i % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.45),
      size: 12 + (i % 3) * 5,
    })),
    juice: createJuiceState(W, H, 22),
  });

  useEffect(() => {
    return () => {
      if (gameSound.getActiveBgmTrack() === 'fish') gameSound.stopGameBgm();
    };
  }, []);

  const startSession = useCallback(() => {
    const s = simRef.current;
    s.phase = 'idle';
    s.ripples = [];
    setPhase('idle');
    setScore(0);
    setCastsLeft(8);
    setCatches([]);
    setLastCatch(null);
    setClaimMessage(null);
    setShowFireworks(false);
    gameSound.chillBell();
  }, []);

  const castLine = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'idle') return;
    s.phase = 'waiting';
    s.bobberX = 240 + Math.random() * 190;
    s.bobberY = 212 + Math.random() * 48;
    s.biteTimer = 75 + Math.floor(Math.random() * 90);
    s.ripples.push({ x: s.bobberX, y: s.bobberY, r: 6, a: 0.9 });
    setPhase('waiting');
    setLastCatch(null);
    gameSound.fishCast();
    window.setTimeout(() => gameSound.fishSplash(), 180);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (simRef.current.phase === 'idle') castLine();
        holdingRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') holdingRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [castLine]);

  useEffect(() => {
    let raf = 0;

    const finishCast = (caught: boolean) => {
      const s = simRef.current;
      const fish = s.activeFish;
      if (caught) {
        gameSound.fishCatch(fish.rare);
        triggerPraise(s.juice, `${fish.emoji} +${fish.points}`, s.bobberX, 150, fish.rare ? 'gold' : 'emerald');
        setLastCatch(fish);
        setCatches((prev) => [fish, ...prev]);
        setScore((prev) => {
          const next = prev + fish.points;
          if (next > bestScore) {
            setBestScore(next);
            onSaveProgress?.({ currentLevel: 1, maxLevel: Math.max(1, Math.floor(next / 200)), bestScore: next });
          }
          return next;
        });
      } else {
        gameSound.clawSlip();
        triggerPraise(s.juice, isVi ? 'Tuột câu!' : 'Escaped!', s.bobberX, 160, 'fire');
      }

      setCastsLeft((prev) => {
        const nextLeft = prev - 1;
        if (nextLeft <= 0) {
          s.phase = 'ended';
          setPhase('ended');
          setShowFireworks(true);
        } else {
          s.phase = 'idle';
          setPhase('idle');
        }
        return nextLeft;
      });
    };

    const loop = () => {
      const s = simRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      stepJuice(s.juice, W, H);

      // Update ambient swimmers
      for (const sw of s.swimmers) {
        sw.x += sw.vx;
        if (sw.x < 35 || sw.x > W - 35) sw.vx = -sw.vx;
      }

      // Update water ripples
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        s.ripples[i].r += 0.65;
        s.ripples[i].a -= 0.015;
        if (s.ripples[i].a <= 0) s.ripples.splice(i, 1);
      }

      if (s.phase === 'waiting') {
        s.biteTimer -= 1;
        if (s.biteTimer % 36 === 0) {
          s.ripples.push({ x: s.bobberX, y: s.bobberY, r: 5, a: 0.7 });
        }
        if (s.biteTimer <= 0) {
          // Pick weighted species
          const roll = Math.random();
          const picked =
            roll > 0.88 ? SPECIES[4] : roll > 0.72 ? SPECIES[3] : roll > 0.48 ? SPECIES[2] : roll > 0.24 ? SPECIES[1] : SPECIES[0];
          s.activeFish = picked;
          s.fishPos = 45;
          s.fishTarget = 25 + Math.random() * 55;
          s.barPos = 45;
          s.barVel = 0;
          s.catchProgress = 34;
          s.phase = 'reeling';
          setPhase('reeling');
          gameSound.fishBite();
          s.ripples.push({ x: s.bobberX, y: s.bobberY, r: 8, a: 1 });
        }
      } else if (s.phase === 'reeling') {
        // Cozy Stardew-style smooth tension bar physics
        if (Math.random() < 0.032 * s.activeFish.speed) {
          s.fishTarget = 12 + Math.random() * 76;
        }
        s.fishVel += (s.fishTarget - s.fishPos) * 0.014 * s.activeFish.speed;
        s.fishVel *= 0.86;
        s.fishPos = Math.max(8, Math.min(92, s.fishPos + s.fishVel));

        if (holdingRef.current) {
          s.barVel += 0.62;
        } else {
          s.barVel -= 0.48;
        }
        s.barVel *= 0.88;
        s.barPos += s.barVel;
        if (s.barPos < 15) {
          s.barPos = 15;
          s.barVel = Math.max(0, -s.barVel * 0.35);
        } else if (s.barPos > 85) {
          s.barPos = 85;
          s.barVel = Math.min(0, -s.barVel * 0.35);
        }

        const inZone = Math.abs(s.fishPos - s.barPos) <= 17;
        if (inZone) {
          s.catchProgress = Math.min(100, s.catchProgress + 0.82);
        } else {
          s.catchProgress = Math.max(0, s.catchProgress - 0.48);
        }

        if (Math.random() < 0.14) {
          s.ripples.push({ x: s.bobberX + (Math.random() - 0.5) * 14, y: s.bobberY, r: 4, a: 0.75 });
        }

        if (s.catchProgress >= 100) {
          finishCast(true);
        } else if (s.catchProgress <= 0) {
          finishCast(false);
        }
      }

      if (ctx) {
        // Golden sunset over Lak Lake / Da Lat Pine Lake
        const sky = ctx.createLinearGradient(0, 0, 0, 175);
        sky.addColorStop(0, '#0F2922');
        sky.addColorStop(0.55, '#2A5944');
        sky.addColorStop(1, '#F3B773');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, 175);

        // Glowing Setting Sun & Reflection
        const sun = ctx.createRadialGradient(W * 0.68, 120, 6, W * 0.68, 120, 74);
        sun.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
        sun.addColorStop(0.45, 'rgba(251, 191, 36, 0.42)');
        sun.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, W, 180);

        // Pine hills silhouette
        ctx.fillStyle = '#0D3324';
        ctx.beginPath();
        ctx.moveTo(0, 175);
        for (let x = 0; x <= W; x += 26) {
          ctx.lineTo(x, 146 - Math.sin(x * 0.015) * 18 - Math.cos(x * 0.03) * 8);
        }
        ctx.lineTo(W, 175);
        ctx.closePath();
        ctx.fill();

        // Tranquil Lake Water
        const water = ctx.createLinearGradient(0, 175, 0, H);
        water.addColorStop(0, '#134E4A');
        water.addColorStop(0.45, '#0F3D3E');
        water.addColorStop(1, '#072427');
        ctx.fillStyle = water;
        ctx.fillRect(0, 175, W, H - 175);

        // Golden Sun Shimmer on Water
        ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
        for (let row = 0; row < 8; row++) {
          const wy = 184 + row * 16;
          const waveW = 80 - row * 7 + Math.sin(performance.now() * 0.003 + row) * 10;
          ctx.fillRect(W * 0.68 - waveW / 2, wy, waveW, 3);
        }

        // Swimming shadows under water
        ctx.fillStyle = 'rgba(2, 18, 20, 0.35)';
        for (const sw of s.swimmers) {
          ctx.save();
          ctx.translate(sw.x, sw.y);
          ctx.scale(sw.vx > 0 ? 1 : -1, 1);
          ctx.beginPath();
          ctx.ellipse(0, 0, sw.size, sw.size * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-sw.size + 2, 0);
          ctx.lineTo(-sw.size - 7, -5);
          ctx.lineTo(-sw.size - 7, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Cozy Wooden Pier & Fisherman on left
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(0, 182, 118, 12);
        ctx.fillStyle = '#3E2514';
        ctx.fillRect(22, 194, 10, 48);
        ctx.fillRect(92, 194, 10, 48);

        // Cozy Fisherman silhouette + bamboo rod
        ctx.fillStyle = '#0B2418';
        ctx.beginPath();
        ctx.arc(76, 152, 10, 0, Math.PI * 2);
        ctx.fill();
        // Straw conical hat (Nón lá chill!)
        ctx.fillStyle = '#EAB308';
        ctx.beginPath();
        ctx.moveTo(58, 150);
        ctx.lineTo(76, 134);
        ctx.lineTo(94, 150);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#065F46';
        ctx.fillRect(66, 162, 20, 22);

        // Bamboo fishing rod
        const rodTipX = 162;
        const rodTipY = s.phase === 'reeling' ? 124 + Math.sin(performance.now() * 0.03) * 7 : 108;
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(86, 166);
        ctx.quadraticCurveTo(126, 126, rodTipX, rodTipY);
        ctx.stroke();

        // Ripples
        for (const rp of s.ripples) {
          ctx.strokeStyle = `rgba(254, 243, 199, ${rp.a})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r * 1.6, rp.r * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Fishing Line + Bobber
        if (s.phase === 'waiting' || s.phase === 'reeling') {
          const bobY = s.bobberY + (s.phase === 'reeling' ? Math.sin(performance.now() * 0.04) * 5 : Math.sin(performance.now() * 0.006) * 2.5);
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(rodTipX, rodTipY);
          ctx.quadraticCurveTo((rodTipX + s.bobberX) / 2, bobY - 22, s.bobberX, bobY);
          ctx.stroke();

          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(s.bobberX, bobY, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s.bobberX, bobY + 2, 4, 0, Math.PI);
          ctx.fill();
        }

        // Interactive Vertical Tension Reel Bar when Reeling!
        if (s.phase === 'reeling') {
          const bx = W - 62;
          const by = 42;
          const bh = 248;

          // Bar backdrop
          ctx.fillStyle = 'rgba(7, 30, 20, 0.88)';
          ctx.beginPath();
          ctx.roundRect(bx - 8, by - 10, 48, bh + 20, 12);
          ctx.fill();
          ctx.strokeStyle = '#C6A667';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Catch track
          ctx.fillStyle = '#0F3D3E';
          ctx.beginPath();
          ctx.roundRect(bx, by, 20, bh, 8);
          ctx.fill();

          // Green player zone
          const zoneH = bh * 0.34;
          const zoneCenterY = by + bh - (s.barPos / 100) * bh;
          ctx.fillStyle = 'rgba(52, 211, 153, 0.72)';
          ctx.beginPath();
          ctx.roundRect(bx + 1, Math.max(by, zoneCenterY - zoneH / 2), 18, Math.min(zoneH, bh), 6);
          ctx.fill();

          // Fish icon marker
          const fishY = by + bh - (s.fishPos / 100) * bh;
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(s.activeFish.emoji, bx + 10, fishY + 6);

          // Progress fill bar beside it
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(bx + 26, by, 7, bh);
          const pH = (s.catchProgress / 100) * bh;
          ctx.fillStyle = s.catchProgress > 65 ? '#34D399' : '#FACC15';
          ctx.fillRect(bx + 26, by + bh - pH, 7, pH);
        }

        drawChillAtmosphere(ctx, s.juice, W, H);
        drawJuiceOverlay(ctx, s.juice, W, H);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [bestScore, isVi, onSaveProgress]);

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

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#082423] text-[#F8F5EF] border border-[#C6A667]/30 shadow-lg">
      <FireworksOverlay active={showFireworks} />

      {/* Top HUD */}
      <div className="px-4 py-2.5 bg-black/25 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[#FDE68A]">
            <Trophy className="w-3.5 h-3.5" />
            <span className="font-mono">{score.toLocaleString()}</span>
            <span className="text-white/55 font-normal">/ {minScore}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-200 font-semibold">
            <Anchor className="w-3.5 h-3.5" />
            {isVi ? `Còn ${castsLeft} lần thả câu` : `${castsLeft} casts left`}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-200">
            <Fish className="w-3.5 h-3.5" />
            {catches.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const on = gameSound.toggleGameBgm('fish');
              setBgmOn(on);
              setMuted(gameSound.muted);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
              bgmOn ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A]' : 'bg-white/10 text-white border-white/15'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{isVi ? 'Nhạc Hồ Chill' : 'Lake BGM'}</span>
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

      {/* Lake Canvas */}
      <div className="relative w-full aspect-[520/340] max-h-[380px] mx-auto select-none">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />

        {lastCatch && phase === 'idle' && (
          <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-black/65 border border-[#C6A667]/50 text-xs flex items-center gap-2">
            <span className="text-lg">{lastCatch.emoji}</span>
            <div>
              <p className="font-bold text-[#FDE68A]">{isVi ? lastCatch.nameVi : lastCatch.nameEn}</p>
              <p className="text-[10px] text-emerald-300">+{lastCatch.points} pts</p>
            </div>
          </div>
        )}

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-[#072020]/84 backdrop-blur-[2px] flex flex-col items-center justify-center p-5 text-center space-y-3">
            <Sparkles className="w-9 h-9 text-[#FDE68A]" />
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#FDE68A]">
              {isVi ? 'ROAR Câu Cá Chill · Hồ Cao Nguyên' : 'ROAR Chill Highland Fishing'}
            </h3>
            <p className="text-xs sm:text-sm text-white/80 max-w-md">
              {isVi
                ? 'Thả cần bên hồ hoàng hôn Tây Nguyên. Khi cá cắn câu, nhấn giữ nút KÉO CẦN (hoặc Space) để giữ cá nằm trong thanh xanh và thu hoạch rương cà phê quý!'
                : 'Cast into the golden-hour highland lake. When a fish bites, hold REEL (or Space) to keep the fish inside the green bar and land rare catches!'}
            </p>
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C6A667] hover:bg-[#D9BA7B] text-[#111111] font-extrabold text-sm cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isVi ? 'Ngồi câu thư giãn' : 'Start Fishing'}</span>
            </button>
          </div>
        )}

        {phase === 'ended' && (
          <div className="absolute inset-0 bg-[#072020]/90 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center space-y-3">
            <Trophy className="w-9 h-9 text-[#FDE68A]" />
            <h3 className="font-serif text-2xl font-bold text-[#FDE68A]">
              {isVi ? 'Hoàn thành chuyến câu hoàng hôn!' : 'Sunset Fishing Complete!'}
            </h3>
            <p className="text-sm text-emerald-200 font-semibold">
              {isVi
                ? `Câu được ${catches.length} chiến lợi phẩm · Tổng ${score.toLocaleString()} điểm`
                : `Caught ${catches.length} trophies · Total ${score.toLocaleString()} pts`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={startSession}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6A667] text-[#111111] text-xs font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isVi ? 'Câu chuyến mới' : 'Fish Again'}</span>
              </button>
              {score >= minScore && (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={() => handleClaimReward(remainingFreeToday <= 0)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-[#071E14] text-xs font-extrabold cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>{isSignedIn ? (isVi ? 'Nhận quà thật' : 'Claim Reward') : isVi ? 'Đăng nhập' : 'Sign in'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const activeRewards = rewards.filter((r) => r.active);
                  if (activeRewards.length) onDemoResult(activeRewards[Math.floor(Math.random() * activeRewards.length)]);
                }}
                className="px-3.5 py-2 rounded-xl border border-white/25 text-xs font-semibold hover:bg-white/10 cursor-pointer"
              >
                {isVi ? 'Mở quà Demo' : 'Demo Prize'}
              </button>
            </div>
            {claimMessage && <p className="text-xs text-amber-300">{claimMessage}</p>}
          </div>
        )}
      </div>

      {/* Primary Single-Button Action Dock */}
      <div className="p-3 bg-black/30 border-t border-white/10 flex items-center justify-between gap-3">
        {phase === 'idle' ? (
          <button
            type="button"
            onClick={castLine}
            className="flex-1 py-3 rounded-xl bg-[#C6A667] hover:bg-[#D9BA7B] text-[#111111] font-extrabold text-sm cursor-pointer transition shadow"
          >
            🎣 {isVi ? 'THẢ CẦN XUỐNG HỒ (SPACE)' : 'CAST FISHING LINE (SPACE)'}
          </button>
        ) : phase === 'waiting' ? (
          <div className="flex-1 py-3 rounded-xl bg-white/10 border border-white/15 text-center text-xs sm:text-sm font-bold text-amber-200 animate-pulse">
            🌊 {isVi ? 'Đang chờ cá cắn câu giữa mặt hồ êm ả...' : 'Waiting peacefully for a bite...'}
          </div>
        ) : phase === 'reeling' ? (
          <button
            type="button"
            onPointerDown={() => {
              holdingRef.current = true;
            }}
            onPointerUp={() => {
              holdingRef.current = false;
            }}
            onPointerLeave={() => {
              holdingRef.current = false;
            }}
            className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-[#062018] font-extrabold text-sm cursor-pointer select-none shadow-lg"
          >
            ⚡ {isVi ? 'NHẤN GIỮ ĐỂ KÉO CẦN LÊN (SPACE)' : 'HOLD TO REEL IN (SPACE)'}
          </button>
        ) : (
          <button
            type="button"
            onClick={startSession}
            className="flex-1 py-3 rounded-xl bg-[#C6A667] text-[#111111] font-extrabold text-sm cursor-pointer"
          >
            {isVi ? 'Bắt đầu câu cá' : 'Start Fishing'}
          </button>
        )}
        <div className="hidden sm:block text-[11px] text-white/65 shrink-0">
          {isSignedIn ? `${userPoints.toLocaleString()} pts` : isVi ? 'Chế độ Chill' : 'Chill Mode'}
        </div>
      </div>
    </div>
  );
};
