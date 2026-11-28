import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Gift,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Truck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';

interface RoarCoffeeJamGameProps {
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

type RoastColor = 'robusta' | 'arabica' | 'reserve' | 'culi';
type Dir = 'up' | 'down' | 'left' | 'right';

interface JamTruck {
  id: string;
  r: number;
  c: number;
  dir: Dir;
  color: RoastColor;
  exited?: boolean;
}

const ROAST_META: Record<
  RoastColor,
  { nameVi: string; nameEn: string; bg: string; border: string; text: string; short: string }
> = {
  robusta: {
    nameVi: 'Robusta',
    nameEn: 'Robusta',
    bg: 'bg-[#00552B]',
    border: 'border-emerald-300/70',
    text: 'text-white',
    short: 'RO',
  },
  arabica: {
    nameVi: 'Arabica',
    nameEn: 'Arabica',
    bg: 'bg-[#C6A667]',
    border: 'border-amber-200',
    text: 'text-[#111111]',
    short: 'AR',
  },
  reserve: {
    nameVi: 'Reserve',
    nameEn: 'Reserve',
    bg: 'bg-[#18181B]',
    border: 'border-[#C6A667]',
    text: 'text-[#FDE68A]',
    short: 'SR',
  },
  culi: {
    nameVi: 'Culi',
    nameEn: 'Culi',
    bg: 'bg-[#9A3412]',
    border: 'border-orange-300/80',
    text: 'text-white',
    short: 'CU',
  },
};

interface LevelDef {
  level: number;
  titleVi: string;
  titleEn: string;
  size: number;
  trucks: JamTruck[];
  orders: RoastColor[];
}

const LEVELS: LevelDef[] = [
  {
    level: 1,
    titleVi: 'Bãi Rang Buôn Ma Thuột',
    titleEn: 'Buon Ma Thuot Yard',
    size: 4,
    orders: ['robusta', 'arabica', 'reserve', 'robusta', 'arabica', 'culi'],
    trucks: [
      { id: 't1', r: 0, c: 1, dir: 'up', color: 'robusta' },
      { id: 't2', r: 1, c: 0, dir: 'left', color: 'arabica' },
      { id: 't3', r: 1, c: 2, dir: 'right', color: 'reserve' },
      { id: 't4', r: 2, c: 1, dir: 'up', color: 'robusta' },
      { id: 't5', r: 2, c: 3, dir: 'right', color: 'arabica' },
      { id: 't6', r: 3, c: 2, dir: 'down', color: 'culi' },
    ],
  },
  {
    level: 2,
    titleVi: 'Đèo Cầu Đất Sương Mù',
    titleEn: 'Cau Dat Highland Pass',
    size: 4,
    orders: ['arabica', 'robusta', 'culi', 'reserve', 'arabica', 'robusta', 'culi', 'reserve'],
    trucks: [
      { id: 'l2-1', r: 0, c: 0, dir: 'left', color: 'arabica' },
      { id: 'l2-2', r: 0, c: 2, dir: 'up', color: 'robusta' },
      { id: 'l2-3', r: 1, c: 1, dir: 'left', color: 'culi' },
      { id: 'l2-4', r: 1, c: 2, dir: 'up', color: 'reserve' },
      { id: 'l2-5', r: 1, c: 3, dir: 'right', color: 'arabica' },
      { id: 'l2-6', r: 2, c: 0, dir: 'down', color: 'robusta' },
      { id: 'l2-7', r: 2, c: 2, dir: 'right', color: 'culi' },
      { id: 'l2-8', r: 3, c: 1, dir: 'down', color: 'reserve' },
    ],
  },
  {
    level: 3,
    titleVi: 'Cảng Giao Hàng Sài Gòn',
    titleEn: 'Saigon Dispatch Hub',
    size: 5,
    orders: ['reserve', 'robusta', 'arabica', 'culi', 'robusta', 'reserve', 'arabica', 'culi', 'robusta', 'arabica'],
    trucks: [
      { id: 'l3-1', r: 0, c: 2, dir: 'up', color: 'reserve' },
      { id: 'l3-2', r: 1, c: 0, dir: 'left', color: 'robusta' },
      { id: 'l3-3', r: 1, c: 2, dir: 'up', color: 'arabica' },
      { id: 'l3-4', r: 1, c: 4, dir: 'right', color: 'culi' },
      { id: 'l3-5', r: 2, c: 1, dir: 'left', color: 'robusta' },
      { id: 'l3-6', r: 2, c: 2, dir: 'right', color: 'reserve' },
      { id: 'l3-7', r: 2, c: 3, dir: 'right', color: 'arabica' },
      { id: 'l3-8', r: 3, c: 1, dir: 'down', color: 'culi' },
      { id: 'l3-9', r: 3, c: 3, dir: 'down', color: 'robusta' },
      { id: 'l3-10', r: 4, c: 2, dir: 'down', color: 'arabica' },
    ],
  },
];

function isPathClear(truck: JamTruck, allTrucks: JamTruck[], size: number): boolean {
  const dr = truck.dir === 'up' ? -1 : truck.dir === 'down' ? 1 : 0;
  const dc = truck.dir === 'left' ? -1 : truck.dir === 'right' ? 1 : 0;
  let r = truck.r + dr;
  let c = truck.c + dc;
  while (r >= 0 && r < size && c >= 0 && c < size) {
    if (allTrucks.some((t) => !t.exited && t.id !== truck.id && t.r === r && t.c === c)) {
      return false;
    }
    r += dr;
    c += dc;
  }
  return true;
}

const MAX_DOCK = 4;

export const RoarCoffeeJamGame: React.FC<RoarCoffeeJamGameProps> = ({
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
  const minScoreToWin = config?.min_score_to_win ?? 250;
  const extraCost = config?.extra_play_cost_points ?? 20;

  const initLv = Math.max(1, Math.min(LEVELS.length, Number(savedProgress?.current_level || 1)));
  const [levelIdx, setLevelIdx] = useState<number>(initLv - 1);
  const [maxLevel, setMaxLevel] = useState<number>(Math.max(initLv, Number(savedProgress?.max_level || 1)));
  const [trucks, setTrucks] = useState<JamTruck[]>(() => LEVELS[initLv - 1].trucks.map((t) => ({ ...t, exited: false })));
  const [ordersQueue, setOrdersQueue] = useState<RoastColor[]>(() => [...LEVELS[initLv - 1].orders]);
  const [dock, setDock] = useState<RoastColor[]>([]);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(Number(savedProgress?.best_score || 0));
  const [blockedId, setBlockedId] = useState<string | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [claimedRun, setClaimedRun] = useState<boolean>(false);
  const [showFireworks, setShowFireworks] = useState<boolean>(false);

  const level = LEVELS[levelIdx];

  const loadLevel = useCallback((idx: number, resetScore = false) => {
    const lv = LEVELS[idx % LEVELS.length];
    setLevelIdx(idx % LEVELS.length);
    setTrucks(lv.trucks.map((t) => ({ ...t, exited: false })));
    setOrdersQueue([...lv.orders]);
    setDock([]);
    setBlockedId(null);
    setHintId(null);
    setStatus('playing');
    setShowFireworks(false);
    if (resetScore) {
      setScore(0);
      setClaimedRun(false);
    }
  }, []);

  useEffect(() => {
    if (score > 0 || bestScore > 0 || maxLevel > 1) {
      onSaveProgress?.({
        currentLevel: levelIdx + 1,
        maxLevel: Math.max(maxLevel, levelIdx + 1),
        bestScore: Math.max(bestScore, score),
        stateJson: { level: levelIdx + 1, bestScore: Math.max(bestScore, score) },
      });
    }
  }, [levelIdx, maxLevel, bestScore, score, onSaveProgress]);

  const activeOrder = ordersQueue[0] || null;

  const fulfillOrders = useCallback((nextDock: RoastColor[], nextOrders: RoastColor[], currentScore: number) => {
    const dockCopy = [...nextDock];
    const ordersCopy = [...nextOrders];
    let gained = 0;

    let matched = true;
    while (matched && ordersCopy.length > 0) {
      matched = false;
      const needed = ordersCopy[0];
      const dockIdx = dockCopy.indexOf(needed);
      if (dockIdx !== -1) {
        dockCopy.splice(dockIdx, 1);
        ordersCopy.shift();
        gained += 55;
        matched = true;
      }
    }

    const total = currentScore + gained;
    setDock(dockCopy);
    setOrdersQueue(ordersCopy);
    if (gained > 0) {
      setScore(total);
      setBestScore((b) => Math.max(b, total));
      if (soundOn) gameSound.baristaServe(gained > 55 ? 2 : 1);
    }

    if (ordersCopy.length === 0) {
      const bonus = 100;
      const finalTotal = total + bonus;
      setScore(finalTotal);
      setBestScore((b) => Math.max(b, finalTotal));
      setMaxLevel((m) => Math.max(m, Math.min(LEVELS.length, levelIdx + 2)));
      setStatus('won');
      setShowFireworks(true);
      if (soundOn) gameSound.victoryFanfare();
    } else if (dockCopy.length >= MAX_DOCK) {
      setStatus('lost');
      if (soundOn) gameSound.gameOver();
    }
  }, [levelIdx, soundOn]);

  const handleTruckClick = (truck: JamTruck) => {
    if (status !== 'playing' || truck.exited) return;
    setHintId(null);

    if (!isPathClear(truck, trucks, level.size)) {
      setBlockedId(truck.id);
      if (soundOn) gameSound.cubeBlocked();
      window.setTimeout(() => setBlockedId(null), 320);
      return;
    }

    if (soundOn) gameSound.cubeWhoosh(2);
    const updatedTrucks = trucks.map((t) => (t.id === truck.id ? { ...t, exited: true } : t));
    setTrucks(updatedTrucks);

    // Send directly to active order if matching, otherwise into staging dock
    if (ordersQueue[0] === truck.color) {
      const nextOrders = ordersQueue.slice(1);
      fulfillOrders(dock, nextOrders, score + 65);
      setScore((s) => s + 65);
    } else {
      const nextDock = [...dock, truck.color];
      fulfillOrders(nextDock, ordersQueue, score + 15);
      setScore((s) => s + 15);
    }
  };

  const handleHint = () => {
    if (status !== 'playing') return;
    const movable = trucks.filter((t) => !t.exited && isPathClear(t, trucks, level.size));
    const best = movable.find((t) => t.color === activeOrder) || movable[0];
    if (best) {
      setHintId(best.id);
      if (soundOn) gameSound.hintChime();
    }
  };

  const gridMap = useMemo(() => {
    const map = new Map<string, JamTruck>();
    for (const t of trucks) {
      if (!t.exited) map.set(`${t.r}-${t.c}`, t);
    }
    return map;
  }, [trucks]);

  const renderDirIcon = (dir: Dir) => {
    if (dir === 'up') return <ArrowUp className="w-4 h-4" />;
    if (dir === 'down') return <ArrowDown className="w-4 h-4" />;
    if (dir === 'left') return <ArrowLeft className="w-4 h-4" />;
    return <ArrowRight className="w-4 h-4" />;
  };

  const handleClaimPrize = async (useExtra = false) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    try {
      const res = await onPlayReal(useExtra, Math.max(score, minScoreToWin));
      if (res?.ok) setClaimedRun(true);
    } finally {
      setClaiming(false);
    }
  };

  const handleDemoClaim = () => {
    if (rewards.length === 0) return;
    onDemoResult(rewards[Math.floor(Math.random() * rewards.length)]);
    setClaimedRun(true);
  };

  const canWinPrize = score >= minScoreToWin;

  return (
    <div className="relative rounded-2xl bg-[#071E14] text-white border border-[#C6A667]/30 p-3 sm:p-4 space-y-3 overflow-hidden">
      <FireworksOverlay active={showFireworks} />

      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-mono font-bold text-[#C6A667]">
            {isVi ? `Màn ${level.level}/${LEVELS.length}` : `Lv ${level.level}/${LEVELS.length}`}
          </span>
          <span className="text-white/25">·</span>
          <span className="font-semibold text-white/90">{isVi ? level.titleVi : level.titleEn}</span>
          <span className="text-white/25">·</span>
          <span className="font-mono font-extrabold text-[#FDE68A] tabular-nums">{score} pts</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleHint}
            className="h-8 px-2.5 rounded-lg bg-[#C6A667]/20 hover:bg-[#C6A667]/30 text-[#FDE68A] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{isVi ? 'Gợi ý' : 'Hint'}</span>
          </button>
          <button
            type="button"
            onClick={() => loadLevel(levelIdx, false)}
            className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isVi ? 'Làm lại' : 'Reset'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#C6A667]" /> : <VolumeX className="w-4 h-4 text-white/50" />}
          </button>
        </div>
      </div>

      {/* Customer Orders Queue */}
      <div className="rounded-xl bg-[#0D2B1D] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-white/70">
            {isVi ? 'Đơn cần giao tiếp:' : 'Next Orders:'}
          </span>
          <div className="flex items-center gap-1.5">
            {ordersQueue.slice(0, 5).map((col, idx) => {
              const meta = ROAST_META[col];
              return (
                <div
                  key={`${col}-${idx}`}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold ${meta.bg} ${meta.border} ${meta.text} ${
                    idx === 0 ? 'ring-2 ring-[#FDE68A] scale-105' : 'opacity-65'
                  }`}
                >
                  {idx === 0 ? '▸ ' : ''}
                  {isVi ? meta.nameVi : meta.nameEn}
                </div>
              );
            })}
            {ordersQueue.length > 5 && (
              <span className="text-[11px] font-mono text-white/55">+{ordersQueue.length - 5}</span>
            )}
          </div>
        </div>
        <span className="text-[11px] font-mono text-[#C6A667] tabular-nums">
          {isVi ? `Còn ${ordersQueue.length} đơn` : `${ordersQueue.length} left`}
        </span>
      </div>

      {/* Roastery Dispatch Yard Grid */}
      <div className="flex flex-col items-center gap-3">
        <div
          className="grid gap-2 p-3 rounded-2xl bg-[#04140D] border border-[#C6A667]/30 w-full max-w-[380px]"
          style={{ gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: level.size * level.size }).map((_, idx) => {
            const r = Math.floor(idx / level.size);
            const c = idx % level.size;
            const truck = gridMap.get(`${r}-${c}`);
            if (!truck) {
              return (
                <div
                  key={`${r}-${c}`}
                  className="aspect-square rounded-xl bg-white/[0.03] border border-white/[0.06]"
                />
              );
            }
            const meta = ROAST_META[truck.color];
            const clear = isPathClear(truck, trucks, level.size);
            const isBlocked = blockedId === truck.id;
            const isHint = hintId === truck.id;

            return (
              <button
                key={truck.id}
                type="button"
                onClick={() => handleTruckClick(truck)}
                className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 transition-transform cursor-pointer select-none ${
                  meta.bg
                } ${meta.border} ${meta.text} ${
                  isBlocked ? 'animate-pulse ring-2 ring-rose-400 scale-95' : 'hover:scale-[1.04] active:scale-95'
                } ${isHint ? 'ring-2 ring-[#FDE68A] shadow-lg' : ''} ${clear ? 'opacity-100' : 'opacity-80'}`}
              >
                <Truck className="w-4 h-4 opacity-90" />
                <div className="flex items-center gap-0.5 text-[11px] font-mono font-black">
                  <span>{meta.short}</span>
                  {renderDirIcon(truck.dir)}
                </div>
              </button>
            );
          })}
        </div>

        {/* 4 Staging Dock Bays */}
        <div className="w-full max-w-[380px] space-y-1">
          <div className="flex items-center justify-between text-[11px] text-white/65">
            <span>{isVi ? 'Bãi chờ giao hàng (Tối đa 4 xe)' : 'Staging Bays (Max 4)'}</span>
            <span className="font-mono tabular-nums">{dock.length}/{MAX_DOCK}</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: MAX_DOCK }).map((_, i) => {
              const col = dock[i];
              const meta = col ? ROAST_META[col] : null;
              return (
                <div
                  key={i}
                  className={`h-11 rounded-xl border flex items-center justify-center text-xs font-extrabold ${
                    meta
                      ? `${meta.bg} ${meta.border} ${meta.text}`
                      : 'bg-white/[0.04] border-dashed border-white/15 text-white/25'
                  }`}
                >
                  {meta ? (isVi ? meta.nameVi : meta.nameEn) : '—'}
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-white/60 text-center">
          {isVi
            ? 'Chạm vào xe có đường mũi tên thông thoáng để đưa ra giao đúng đơn màu cà phê ở hàng trên!'
            : 'Tap any unobstructed truck along its arrow direction to dispatch matching coffee orders!'}
        </p>

        {/* Win / Loss Panel */}
        {status !== 'playing' && (
          <div className="w-full max-w-[420px] rounded-xl bg-[#0D2E20] border border-[#C6A667]/40 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FDE68A]" />
              <span className="text-sm font-bold">
                {status === 'won'
                  ? isVi
                    ? `Thông suốt! Hoàn thành ${level.titleVi} — ${score} điểm!`
                    : `Yard Cleared! ${level.titleEn} — ${score} pts!`
                  : isVi
                    ? 'Bãi chờ đã kín 4 xe! Thử sắp xếp thứ tự khác nhé.'
                    : 'Staging bays full! Try a different dispatch sequence.'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {status === 'won' && levelIdx < LEVELS.length - 1 && (
                <button
                  type="button"
                  onClick={() => loadLevel(levelIdx + 1, false)}
                  className="flex-1 h-10 px-4 rounded-lg bg-[#00552B] hover:bg-[#006B37] text-white font-bold text-xs cursor-pointer"
                >
                  {isVi ? `Qua Màn ${levelIdx + 2} →` : `Next Level ${levelIdx + 2} →`}
                </button>
              )}
              <button
                type="button"
                onClick={() => loadLevel(levelIdx, status === 'lost')}
                className="h-10 px-3 rounded-lg bg-white/12 hover:bg-white/20 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isVi ? 'Chơi lại màn này' : 'Replay Level'}</span>
              </button>
            </div>

            {status === 'won' && canWinPrize && !claimedRun && (
              <div className="flex flex-wrap gap-2 pt-1">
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
