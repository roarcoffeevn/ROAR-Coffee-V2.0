import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Gift,
  Heart,
  Music,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';
import { createJuiceState, drawChillAtmosphere, drawJuiceOverlay, stepJuice, triggerBombExplosion, triggerPraise } from './roarGameJuice';

interface RoarTowerGameProps {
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

const W = 520;
const H = 340;

type TowerKind = 'espresso' | 'coldbrew' | 'phin' | 'matcha';

const TOWER_SPECS: Record<
  TowerKind,
  {
    nameVi: string;
    nameEn: string;
    cost: number;
    range: number;
    damage: number;
    cooldown: number;
    color: string;
    emoji: string;
  }
> = {
  espresso: { nameVi: 'Espresso', nameEn: 'Espresso', cost: 45, range: 112, damage: 18, cooldown: 20, color: '#D97706', emoji: '☕' },
  coldbrew: { nameVi: 'Cold Brew Băng', nameEn: 'Cold Brew Ice', cost: 65, range: 105, damage: 12, cooldown: 28, color: '#38BDF8', emoji: '🧊' },
  phin: { nameVi: 'Phin Đại Bác', nameEn: 'Phin Cannon', cost: 85, range: 118, damage: 40, cooldown: 52, color: '#F59E0B', emoji: '💥' },
  matcha: { nameVi: 'Matcha Laser', nameEn: 'Matcha Laser', cost: 110, range: 138, damage: 30, cooldown: 24, color: '#34D399', emoji: '🍵' },
};

const WAYPOINTS: Array<[number, number]> = [
  [0, 88],
  [145, 88],
  [145, 250],
  [335, 250],
  [335, 108],
  [520, 108],
];

const BUILD_PADS: Array<{ id: number; x: number; y: number }> = [
  { id: 1, x: 86, y: 152 },
  { id: 2, x: 215, y: 120 },
  { id: 3, x: 215, y: 192 },
  { id: 4, x: 278, y: 186 },
  { id: 5, x: 398, y: 176 },
  { id: 6, x: 408, y: 54 },
  { id: 7, x: 96, y: 274 },
  { id: 8, x: 274, y: 302 },
];

interface TowerObj {
  padId: number;
  x: number;
  y: number;
  kind: TowerKind;
  level: number;
  cd: number;
}

interface EnemyObj {
  id: number;
  x: number;
  y: number;
  wpIdx: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  reward: number;
  boss: boolean;
}

interface BulletObj {
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetId: number;
  damage: number;
  kind: TowerKind;
  color: string;
}

export const RoarTowerGame: React.FC<RoarTowerGameProps> = ({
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
  const [phase, setPhase] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [selectedTool, setSelectedTool] = useState<TowerKind>('espresso');
  const [beansGold, setBeansGold] = useState(130);
  const [lives, setLives] = useState(10);
  const [wave, setWave] = useState(1);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => Math.max(0, savedProgress?.best_score || 0));
  const [muted, setMuted] = useState(gameSound.muted);
  const [bgmOn, setBgmOn] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [showFireworks, setShowFireworks] = useState(false);

  const simRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'won' | 'lost',
    gold: 130,
    lives: 10,
    wave: 1,
    score: 0,
    towers: [] as TowerObj[],
    enemies: [] as EnemyObj[],
    bullets: [] as BulletObj[],
    spawnQueue: 0,
    spawnTimer: 0,
    wavePause: 40,
    enemyId: 1,
    juice: createJuiceState(W, H, 16),
  });

  useEffect(() => {
    return () => {
      if (gameSound.getActiveBgmTrack() === 'tower') gameSound.stopGameBgm();
    };
  }, []);

  const startGame = useCallback(() => {
    const s = simRef.current;
    s.phase = 'playing';
    s.gold = 140;
    s.lives = 10;
    s.wave = 1;
    s.score = 0;
    s.towers = [];
    s.enemies = [];
    s.bullets = [];
    s.spawnQueue = 7;
    s.spawnTimer = 25;
    s.wavePause = 0;
    s.enemyId = 1;
    s.juice = createJuiceState(W, H, 16);
    setPhase('playing');
    setBeansGold(140);
    setLives(10);
    setWave(1);
    setScore(0);
    setClaimMessage(null);
    setShowFireworks(false);
    gameSound.towerPlace();
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (s.phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;

    for (const pad of BUILD_PADS) {
      if (Math.hypot(cx - pad.x, cy - pad.y) <= 24) {
        const existing = s.towers.find((t) => t.padId === pad.id);
        if (existing) {
          const upgradeCost = Math.round(TOWER_SPECS[existing.kind].cost * 0.85 * existing.level);
          if (existing.level < 3 && s.gold >= upgradeCost) {
            s.gold -= upgradeCost;
            existing.level += 1;
            setBeansGold(s.gold);
            gameSound.survivorLevelUp();
            triggerPraise(s.juice, `LV.${existing.level}!`, pad.x, pad.y - 14, 'gold');
          } else {
            gameSound.cubeBlocked();
          }
          return;
        }
        const spec = TOWER_SPECS[selectedTool];
        if (s.gold >= spec.cost) {
          s.gold -= spec.cost;
          s.towers.push({ padId: pad.id, x: pad.x, y: pad.y, kind: selectedTool, level: 1, cd: 0 });
          setBeansGold(s.gold);
          gameSound.towerPlace();
        } else {
          gameSound.cubeBlocked();
        }
        return;
      }
    }
  };

  useEffect(() => {
    let raf = 0;
    let tick = 0;

    const loop = () => {
      const s = simRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      stepJuice(s.juice, W, H);
      tick++;

      if (s.phase === 'playing') {
        // Spawn enemies
        if (s.spawnQueue > 0) {
          s.spawnTimer--;
          if (s.spawnTimer <= 0) {
            const isBoss = s.wave >= 3 && s.spawnQueue === 1;
            const baseHp = 48 + s.wave * 28;
            s.enemies.push({
              id: s.enemyId++,
              x: WAYPOINTS[0][0],
              y: WAYPOINTS[0][1],
              wpIdx: 1,
              hp: isBoss ? baseHp * 3.1 : baseHp,
              maxHp: isBoss ? baseHp * 3.1 : baseHp,
              speed: isBoss ? 0.72 : 1.05 + s.wave * 0.1,
              slowTimer: 0,
              reward: isBoss ? 55 : 16 + s.wave * 2,
              boss: isBoss,
            });
            s.spawnQueue--;
            s.spawnTimer = Math.max(26, 56 - s.wave * 5);
          }
        } else if (s.enemies.length === 0) {
          if (s.wave >= 5) {
            s.phase = 'won';
            s.score += s.lives * 25;
            setScore(s.score);
            setPhase('won');
            setShowFireworks(true);
            gameSound.victoryFanfare();
            if (s.score > bestScore) {
              setBestScore(s.score);
              onSaveProgress?.({ currentLevel: 5, maxLevel: 5, bestScore: s.score });
            }
          } else {
            s.wavePause++;
            if (s.wavePause > 65) {
              s.wave += 1;
              s.wavePause = 0;
              s.gold += 35;
              s.spawnQueue = 6 + s.wave * 2;
              s.spawnTimer = 20;
              setWave(s.wave);
              setBeansGold(s.gold);
              triggerPraise(s.juice, `WAVE ${s.wave}!`, W / 2, 120, 'gold');
              gameSound.praiseChime(s.wave);
            }
          }
        }

        // Move enemies
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const en = s.enemies[i];
          if (en.slowTimer > 0) en.slowTimer--;
          const target = WAYPOINTS[en.wpIdx];
          if (!target) {
            s.enemies.splice(i, 1);
            s.lives = Math.max(0, s.lives - (en.boss ? 3 : 1));
            setLives(s.lives);
            gameSound.catchBad();
            if (s.lives <= 0) {
              s.phase = 'lost';
              setPhase('lost');
              gameSound.gameOver();
              if (s.score > bestScore) {
                setBestScore(s.score);
                onSaveProgress?.({ currentLevel: s.wave, maxLevel: s.wave, bestScore: s.score });
              }
            }
            continue;
          }
          const dx = target[0] - en.x;
          const dy = target[1] - en.y;
          const dist = Math.hypot(dx, dy);
          const spd = en.speed * (en.slowTimer > 0 ? 0.52 : 1);
          if (dist <= spd) {
            en.x = target[0];
            en.y = target[1];
            en.wpIdx++;
          } else {
            en.x += (dx / dist) * spd;
            en.y += (dy / dist) * spd;
          }
        }

        // Towers fire
        for (const tw of s.towers) {
          if (tw.cd > 0) {
            tw.cd--;
            continue;
          }
          const spec = TOWER_SPECS[tw.kind];
          const range = spec.range + (tw.level - 1) * 16;
          let bestTarget: EnemyObj | null = null;
          let maxProgress = -1;
          for (const en of s.enemies) {
            if (Math.hypot(en.x - tw.x, en.y - tw.y) <= range) {
              const prog = en.wpIdx * 1000 + en.x;
              if (prog > maxProgress) {
                maxProgress = prog;
                bestTarget = en;
              }
            }
          }
          if (bestTarget) {
            tw.cd = Math.max(10, Math.round(spec.cooldown * (1 - (tw.level - 1) * 0.14)));
            const dmg = Math.round(spec.damage * (1 + (tw.level - 1) * 0.5));
            s.bullets.push({
              x: tw.x,
              y: tw.y - 6,
              tx: bestTarget.x,
              ty: bestTarget.y,
              targetId: bestTarget.id,
              damage: dmg,
              kind: tw.kind,
              color: spec.color,
            });
            gameSound.towerShoot(tw.kind);
          }
        }

        // Move bullets
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          const target = s.enemies.find((en) => en.id === b.targetId);
          if (target) {
            b.tx = target.x;
            b.ty = target.y;
          }
          const dx = b.tx - b.x;
          const dy = b.ty - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            if (b.kind === 'phin') {
              triggerBombExplosion(s.juice, b.tx, b.ty, 'medium', '#F59E0B');
              for (const en of s.enemies) {
                if (Math.hypot(en.x - b.tx, en.y - b.ty) <= 46) en.hp -= b.damage;
              }
            } else if (target) {
              target.hp -= b.damage;
              if (b.kind === 'coldbrew') target.slowTimer = 95;
            }
            s.bullets.splice(i, 1);
          } else {
            b.x += (dx / dist) * 7.5;
            b.y += (dy / dist) * 7.5;
          }
        }

        // Remove defeated enemies
        let earnedScore = 0;
        let earnedGold = 0;
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          if (s.enemies[i].hp <= 0) {
            const dead = s.enemies[i];
            earnedGold += dead.reward;
            earnedScore += dead.boss ? 160 : 35;
            s.enemies.splice(i, 1);
          }
        }
        if (earnedScore > 0) {
          s.gold += earnedGold;
          s.score += earnedScore;
          setBeansGold(s.gold);
          setScore(s.score);
          if (tick % 2 === 0) gameSound.coinClink();
        }
      }

      // Render Highland Defense Board
      if (ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0C3422');
        bg.addColorStop(1, '#082316');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        drawChillAtmosphere(ctx, s.juice, W, H);

        // Winding Basalt Trail
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#4A3121';
        ctx.lineWidth = 34;
        ctx.beginPath();
        WAYPOINTS.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = '#C6A667';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        WAYPOINTS.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);

        // ROAR Roastery Base on right end
        ctx.fillStyle = '#00552B';
        ctx.beginPath();
        ctx.roundRect(W - 44, 78, 40, 60, 10);
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏰', W - 24, 114);

        // Build Pads & Placed Towers
        for (const pad of BUILD_PADS) {
          const tw = s.towers.find((t) => t.padId === pad.id);
          if (!tw) {
            ctx.fillStyle = 'rgba(198, 166, 103, 0.16)';
            ctx.beginPath();
            ctx.arc(pad.x, pad.y, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(253, 230, 138, 0.75)';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('+', pad.x, pad.y + 5);
          } else {
            const spec = TOWER_SPECS[tw.kind];
            ctx.fillStyle = '#112E20';
            ctx.beginPath();
            ctx.arc(tw.x, tw.y, 19, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = spec.color;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.font = '17px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(spec.emoji, tw.x, tw.y + 6);
            // Level pips
            for (let lv = 0; lv < tw.level; lv++) {
              ctx.fillStyle = '#FDE68A';
              ctx.beginPath();
              ctx.arc(tw.x - 8 + lv * 8, tw.y - 22, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Enemies (Sleepy Golems & Frost Bugs)
        for (const en of s.enemies) {
          const r = en.boss ? 17 : 12;
          ctx.fillStyle = en.slowTimer > 0 ? '#38BDF8' : en.boss ? '#DC2626' : '#7C3AED';
          ctx.beginPath();
          ctx.arc(en.x, en.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FEF3C7';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.font = en.boss ? '16px sans-serif' : '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(en.boss ? '👹' : '😴', en.x, en.y + 5);

          // HP bar
          const pct = Math.max(0, en.hp / en.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(en.x - r, en.y - r - 8, r * 2, 4);
          ctx.fillStyle = pct > 0.5 ? '#34D399' : '#F59E0B';
          ctx.fillRect(en.x - r, en.y - r - 8, r * 2 * pct, 4);
        }

        // Projectiles
        for (const b of s.bullets) {
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.kind === 'phin' ? 6 : 4, 0, Math.PI * 2);
          ctx.fill();
        }

        drawJuiceOverlay(ctx, s.juice, W, H);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [bestScore, onSaveProgress]);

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
    <div className="relative rounded-2xl overflow-hidden bg-[#092518] text-[#F8F5EF] border border-[#C6A667]/30 shadow-lg">
      <FireworksOverlay active={showFireworks} />

      {/* Top HUD */}
      <div className="px-4 py-2.5 bg-black/25 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 font-bold text-[#FDE68A]">
            <Trophy className="w-3.5 h-3.5" />
            <span className="font-mono">{score.toLocaleString()}</span>
            <span className="text-white/55 font-normal">/ {minScore}</span>
          </span>
          <span className="font-bold text-amber-300">🫘 {beansGold}</span>
          <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
            <Heart className="w-3.5 h-3.5 fill-current" />
            {lives}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
            <Shield className="w-3.5 h-3.5" />
            Wave {wave}/5
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const on = gameSound.toggleGameBgm('tower');
              setBgmOn(on);
              setMuted(gameSound.muted);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
              bgmOn ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A]' : 'bg-white/10 text-white border-white/15'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{isVi ? 'Nhạc Chiến Thuật' : 'Battle BGM'}</span>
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

      {/* Arena Canvas */}
      <div className="relative w-full aspect-[520/340] max-h-[380px] mx-auto select-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onClick={handleCanvasClick}
          className="w-full h-full block cursor-pointer"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-[#071D13]/85 backdrop-blur-[2px] flex flex-col items-center justify-center p-5 text-center space-y-3">
            <Flame className="w-9 h-9 text-[#FDE68A]" />
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#FDE68A]">
              {isVi ? 'ROAR Thủ Thành Cà Phê · Highland Defense' : 'ROAR Coffee Tower Defense'}
            </h3>
            <p className="text-xs sm:text-sm text-white/80 max-w-md">
              {isVi
                ? 'Chọn loại tháp cà phê bên dưới rồi chạm vào các ô (+) trên bản đồ để đặt tháp, chạm lần nữa để nâng cấp Lv.3 ngăn bầy Cơn Buồn Ngủ tấn công Xưởng Rang!'
                : 'Select a coffee tower below, click (+) pads on the map to build, and click again to upgrade up to Lv.3 to defend the ROAR Roastery across 5 waves!'}
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C6A667] hover:bg-[#D9BA7B] text-[#111111] font-extrabold text-sm cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isVi ? 'Bắt đầu thủ thành' : 'Defend Roastery'}</span>
            </button>
          </div>
        )}

        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#071D13]/90 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center space-y-3">
            <Trophy className="w-9 h-9 text-[#FDE68A]" />
            <h3 className="font-serif text-2xl font-bold text-[#FDE68A]">
              {phase === 'won'
                ? isVi
                  ? 'Bảo vệ Xưởng Rang Thành Công!'
                  : 'Roastery Defended!'
                : isVi
                ? 'Xưởng Rang đã bị bao vây!'
                : 'Roastery Overrun!'}
            </h3>
            <p className="text-sm text-emerald-200 font-semibold">
              {isVi
                ? `Điểm: ${score.toLocaleString()} · Đạt Wave ${wave}/5 · Kỷ lục: ${bestScore.toLocaleString()}`
                : `Score: ${score.toLocaleString()} · Wave ${wave}/5 · Best: ${bestScore.toLocaleString()}`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6A667] text-[#111111] text-xs font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isVi ? 'Chơi lại' : 'Play Again'}</span>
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

      {/* 4-Tower Builder Dock */}
      <div className="p-2.5 bg-black/30 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(Object.keys(TOWER_SPECS) as TowerKind[]).map((kind) => {
          const spec = TOWER_SPECS[kind];
          const active = selectedTool === kind;
          const canAfford = beansGold >= spec.cost;
          return (
            <button
              key={kind}
              type="button"
              onClick={() => {
                setSelectedTool(kind);
                gameSound.tick();
              }}
              className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-1.5 ${
                active
                  ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A] font-extrabold'
                  : 'bg-white/8 text-white border-white/15 hover:bg-white/15'
              } ${!canAfford && !active ? 'opacity-55' : ''}`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span className="text-base shrink-0">{spec.emoji}</span>
                <span className="text-[11px] font-bold truncate">{isVi ? spec.nameVi : spec.nameEn}</span>
              </span>
              <span className="text-[11px] font-mono font-extrabold shrink-0">🫘{spec.cost}</span>
            </button>
          );
        })}
      </div>
      {isSignedIn && (
        <div className="px-3 pb-2 text-[10px] text-white/55 text-right">
          {isVi ? 'Chạm vào tháp đã xây để nâng cấp sức mạnh' : 'Click an existing tower to upgrade'} · {userPoints.toLocaleString()} pts
        </div>
      )}
    </div>
  );
};
