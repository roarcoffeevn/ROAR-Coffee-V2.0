import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Gift,
  Lightbulb,
  Music,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { StageProgressBar } from './StageProgressUI';
import { gameSound } from './RoarGamesSound';

interface RoarMahjongGameProps {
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

interface TileSymbol {
  kind: string;
  emoji: string;
  labelVi: string;
  labelEn: string;
  accent: string;
  bg: string;
  suit: string;
}

const SYMBOLS: TileSymbol[] = [
  { kind: 'robusta', emoji: '🫘', labelVi: 'Robusta', labelEn: 'Robusta', accent: '#78350F', bg: '#FEF3C7', suit: 'HẠT' },
  { kind: 'phin', emoji: '☕', labelVi: 'Phin Đồng', labelEn: 'Phin', accent: '#065F46', bg: '#D1FAE5', suit: 'PHA' },
  { kind: 'blossom', emoji: '🌸', labelVi: 'Hoa Cà Phê', labelEn: 'Blossom', accent: '#9D174D', bg: '#FCE7F3', suit: 'HOA' },
  { kind: 'leaf', emoji: '🌿', labelVi: 'Lá Cao Nguyên', labelEn: 'Leaf', accent: '#166534', bg: '#DCFCE7', suit: 'LÁ' },
  { kind: 'matcha', emoji: '🍵', labelVi: 'Matcha', labelEn: 'Matcha', accent: '#15803D', bg: '#ECFCCB', suit: 'TRÀ' },
  { kind: 'honey', emoji: '🍯', labelVi: 'Mật Ong', labelEn: 'Honey', accent: '#B45309', bg: '#FEF9C3', suit: 'MẬT' },
  { kind: 'ice', emoji: '🧊', labelVi: 'Cold Brew', labelEn: 'Cold Brew', accent: '#0369A1', bg: '#E0F2FE', suit: 'ĐÁ' },
  { kind: 'gold', emoji: '🪙', labelVi: 'Xu ROAR', labelEn: 'Gold Coin', accent: '#92400E', bg: '#FDE68A', suit: 'XU' },
  { kind: 'pepper', emoji: '🌶️', labelVi: 'Tiêu Đỏ', labelEn: 'Pepper', accent: '#B91C1C', bg: '#FEE2E2', suit: 'TIÊU' },
  { kind: 'sun', emoji: '☀️', labelVi: 'Nắng Ban Mê', labelEn: 'Highland Sun', accent: '#C2410C', bg: '#FFEDD5', suit: 'NẮNG' },
  { kind: 'cloud', emoji: '☁️', labelVi: 'Mây Đà Lạt', labelEn: 'Cloud', accent: '#334155', bg: '#F1F5F9', suit: 'MÂY' },
  { kind: 'crown', emoji: '👑', labelVi: 'Hảo Hạng', labelEn: 'Royal', accent: '#6D28D9', bg: '#EDE9FE', suit: 'VIP' },
];

interface MahjongTile {
  id: number;
  kind: string;
  x: number; // grid col (step 2)
  y: number; // grid row (step 2)
  z: number; // layer 0..2
  removed: boolean;
}

function buildStageLayout(stage: number): Array<{ x: number; y: number; z: number }> {
  const coords: Array<{ x: number; y: number; z: number }> = [];
  const variant = (stage - 1) % 3;

  if (variant === 0) {
    // Classic Zen Pyramid (36 tiles -> 18 pairs)
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        coords.push({ x: c * 2, y: r * 2, z: 0 });
      }
    }
    for (let r = 0; r < 2; r++) {
      for (let c = 1; c < 5; c++) {
        coords.push({ x: c * 2, y: (r + 1) * 2, z: 1 });
      }
    }
    coords.push({ x: 4, y: 3, z: 2 }, { x: 6, y: 3, z: 2 }, { x: 4, y: 1, z: 2 }, { x: 6, y: 1, z: 2 });
  } else if (variant === 1) {
    // Twin Highland Pagodas (40 tiles -> 20 pairs)
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        if ((r === 0 || r === 3) && (c === 2 || c === 3)) continue;
        coords.push({ x: c * 2, y: r * 2, z: 0 });
      }
    }
    for (let r = 1; r <= 2; r++) {
      for (let c = 0; c < 6; c++) {
        coords.push({ x: c * 2, y: r * 2, z: 1 });
      }
    }
    for (let c = 1; c <= 4; c++) {
      coords.push({ x: c * 2, y: 3, z: 2 });
    }
    // Ensure even count
    if (coords.length % 2 !== 0) coords.pop();
  } else {
    // Lotus Sanctuary (44 tiles -> 22 pairs)
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        if ((r === 0 || r === 4) && (c === 0 || c === 5)) continue;
        coords.push({ x: c * 2, y: r * 2, z: 0 });
      }
    }
    for (let r = 1; r <= 3; r++) {
      for (let c = 1; c <= 4; c++) {
        coords.push({ x: c * 2, y: r * 2, z: 1 });
      }
    }
    coords.push({ x: 4, y: 4, z: 2 }, { x: 6, y: 4, z: 2 }, { x: 4, y: 2, z: 2 }, { x: 6, y: 2, z: 2 });
    if (coords.length % 2 !== 0) coords.pop();
  }
  return coords;
}

function generateSolvableBoard(stage: number): MahjongTile[] {
  const layout = buildStageLayout(stage);
  const pairCount = Math.floor(layout.length / 2);
  const symbolPoolCount = Math.min(SYMBOLS.length, 7 + Math.min(5, Math.floor(stage / 2)));
  const pool = SYMBOLS.slice(0, symbolPoolCount);

  const kinds: string[] = [];
  for (let i = 0; i < pairCount; i++) {
    const sym = pool[i % pool.length].kind;
    kinds.push(sym, sym);
  }
  // Fisher-Yates shuffle
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }

  return layout.slice(0, pairCount * 2).map((pos, idx) => ({
    id: idx + 1,
    kind: kinds[idx],
    x: pos.x,
    y: pos.y,
    z: pos.z,
    removed: false,
  }));
}

function isTileFree(tile: MahjongTile, all: MahjongTile[]): boolean {
  if (tile.removed) return false;
  let blockedAbove = false;
  let blockedLeft = false;
  let blockedRight = false;

  for (const other of all) {
    if (other.removed || other.id === tile.id) continue;
    // Covered from above if overlaps x & y within 1.8 units on higher layer
    if (other.z > tile.z && Math.abs(other.x - tile.x) < 1.9 && Math.abs(other.y - tile.y) < 1.9) {
      blockedAbove = true;
      break;
    }
    if (other.z === tile.z && Math.abs(other.y - tile.y) < 1.6) {
      if (other.x === tile.x - 2) blockedLeft = true;
      if (other.x === tile.x + 2) blockedRight = true;
    }
  }
  if (blockedAbove) return false;
  return !(blockedLeft && blockedRight);
}

export const RoarMahjongGame: React.FC<RoarMahjongGameProps> = ({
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

  const [stage, setStage] = useState<number>(() => Math.max(1, savedProgress?.current_level || 1));
  const [maxStage, setMaxStage] = useState<number>(() => Math.max(1, savedProgress?.max_level || 1));
  const [bestScore, setBestScore] = useState<number>(() => Math.max(0, savedProgress?.best_score || 0));
  const [tiles, setTiles] = useState<MahjongTile[]>(() => generateSolvableBoard(Math.max(1, savedProgress?.current_level || 1)));
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hintIds, setHintIds] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shufflesLeft, setShufflesLeft] = useState(3);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'cleared'>('ready');
  const [muted, setMuted] = useState(gameSound.muted);
  const [bgmOn, setBgmOn] = useState(false);
  const [floatingPraise, setFloatingPraise] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [showFireworks, setShowFireworks] = useState(false);
  const lastMatchTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (gameSound.getActiveBgmTrack() === 'mahjong') {
        gameSound.stopGameBgm();
      }
    };
  }, []);

  const freeIds = useMemo(() => {
    const set = new Set<number>();
    for (const tile of tiles) {
      if (isTileFree(tile, tiles)) set.add(tile.id);
    }
    return set;
  }, [tiles]);

  const availablePairs = useMemo(() => {
    const freeList = tiles.filter((t) => !t.removed && freeIds.has(t.id));
    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < freeList.length; i++) {
      for (let j = i + 1; j < freeList.length; j++) {
        if (freeList[i].kind === freeList[j].kind) {
          pairs.push([freeList[i].id, freeList[j].id]);
        }
      }
    }
    return pairs;
  }, [tiles, freeIds]);

  const remainingCount = useMemo(() => tiles.filter((t) => !t.removed).length, [tiles]);

  const startStage = useCallback(
    (targetStage: number, keepScore = false) => {
      const nextBoard = generateSolvableBoard(targetStage);
      setStage(targetStage);
      setTiles(nextBoard);
      setSelectedId(null);
      setHintIds(null);
      if (!keepScore) setScore(0);
      setCombo(0);
      setShufflesLeft(3);
      setHintsLeft(3);
      setPhase('playing');
      setClaimMessage(null);
      setShowFireworks(false);
      gameSound.mahjongSelect();
    },
    []
  );

  const handleShuffle = useCallback(
    (freeAuto = false) => {
      if (!freeAuto && shufflesLeft <= 0) return;
      const active = tiles.filter((t) => !t.removed);
      const kinds = active.map((t) => t.kind);
      for (let i = kinds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
      }
      let kIdx = 0;
      const nextTiles = tiles.map((t) => (t.removed ? t : { ...t, kind: kinds[kIdx++] }));
      setTiles(nextTiles);
      setSelectedId(null);
      setHintIds(null);
      if (!freeAuto) setShufflesLeft((s) => Math.max(0, s - 1));
      gameSound.cubeShuffle();
      setFloatingPraise(isVi ? 'Đã xáo lại bàn bài!' : 'Board Shuffled!');
      window.setTimeout(() => setFloatingPraise(null), 1300);
    },
    [tiles, shufflesLeft, isVi]
  );

  // Auto-shuffle softly if deadlocked while tiles remain
  useEffect(() => {
    if (phase === 'playing' && remainingCount > 0 && availablePairs.length === 0) {
      const timer = window.setTimeout(() => handleShuffle(true), 650);
      return () => window.clearTimeout(timer);
    }
  }, [phase, remainingCount, availablePairs.length, handleShuffle]);

  const handleTileClick = (tile: MahjongTile) => {
    if (phase !== 'playing') {
      setPhase('playing');
    }
    if (tile.removed) return;
    if (!freeIds.has(tile.id)) {
      gameSound.cubeBlocked();
      return;
    }

    if (selectedId === null) {
      setSelectedId(tile.id);
      setHintIds(null);
      gameSound.mahjongSelect();
      return;
    }

    if (selectedId === tile.id) {
      setSelectedId(null);
      return;
    }

    const first = tiles.find((t) => t.id === selectedId);
    if (!first || first.removed) {
      setSelectedId(tile.id);
      return;
    }

    if (first.kind === tile.kind) {
      const now = Date.now();
      const nextCombo = now - lastMatchTimeRef.current < 4500 ? combo + 1 : 1;
      lastMatchTimeRef.current = now;
      const gain = 40 + nextCombo * 15;
      const nextScore = score + gain;
      const nextTiles = tiles.map((t) =>
        t.id === first.id || t.id === tile.id ? { ...t, removed: true } : t
      );
      setTiles(nextTiles);
      setSelectedId(null);
      setHintIds(null);
      setCombo(nextCombo);
      setScore(nextScore);
      gameSound.mahjongMatch(nextCombo);

      if (nextCombo >= 3) {
        setFloatingPraise(`Combo x${nextCombo} · +${gain}`);
        window.setTimeout(() => setFloatingPraise(null), 1100);
      }

      const left = nextTiles.filter((t) => !t.removed).length;
      if (left === 0) {
        const finalScore = nextScore + 150;
        setScore(finalScore);
        setPhase('cleared');
        setShowFireworks(true);
        gameSound.victoryFanfare();
        const nextMax = Math.max(maxStage, stage + 1);
        const nextBest = Math.max(bestScore, finalScore);
        setMaxStage(nextMax);
        setBestScore(nextBest);
        onSaveProgress?.({
          currentLevel: stage + 1,
          maxLevel: nextMax,
          bestScore: nextBest,
        });
      } else if (nextScore > bestScore) {
        setBestScore(nextScore);
        onSaveProgress?.({
          currentLevel: stage,
          maxLevel: maxStage,
          bestScore: nextScore,
        });
      }
    } else {
      setSelectedId(tile.id);
      setCombo(0);
      gameSound.mahjongSelect();
    }
  };

  const handleHint = () => {
    if (hintsLeft <= 0 || availablePairs.length === 0) return;
    setHintIds(availablePairs[0]);
    setHintsLeft((h) => Math.max(0, h - 1));
    gameSound.hintChime();
  };

  const handleClaimReward = async (useExtra: boolean) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    setClaimMessage(null);
    try {
      const res = await onPlayReal(useExtra, Math.max(score, minScore));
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
    const pick = activeRewards[Math.floor(Math.random() * activeRewards.length)];
    gameSound.victoryFanfare();
    onDemoResult(pick);
  };

  const symbolMap = useMemo(() => {
    const map: Record<string, TileSymbol> = {};
    for (const s of SYMBOLS) map[s.kind] = s;
    return map;
  }, []);

  const sortedTiles = useMemo(
    () => [...tiles].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x),
    [tiles]
  );

  const toggleMute = () => {
    gameSound.muted = !muted;
    setMuted(!muted);
    if (!muted) {
      gameSound.stopGameBgm();
      setBgmOn(false);
    }
  };

  const toggleBgm = () => {
    const active = gameSound.toggleGameBgm('mahjong');
    setBgmOn(active);
    setMuted(gameSound.muted);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#0E2F20] via-[#133A28] to-[#0B2217] text-[#F8F5EF] border border-[#C6A667]/30 shadow-lg">
      <FireworksOverlay active={showFireworks} />

      {/* Top HUD */}
      <div className="px-4 py-3 bg-black/25 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">
            <Trophy className="w-4 h-4" />
            <span className="font-mono tabular-nums">{score.toLocaleString()}</span>
            <span className="text-white/60 font-normal">/ {minScore}đ</span>
          </div>
          <div className="text-xs text-emerald-200 font-semibold">
            {isVi ? `Còn ${remainingCount} quân` : `${remainingCount} tiles left`}
          </div>
          {combo >= 2 && (
            <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 animate-pulse">
              <Flame className="w-3.5 h-3.5" />
              <span>x{combo}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleBgm}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer transition ${
              bgmOn
                ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A]'
                : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{bgmOn ? (isVi ? 'Nhạc Thiền ON' : 'Zen BGM ON') : (isVi ? 'Nhạc Thiền' : 'Zen BGM')}</span>
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="w-8 h-7 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 inline-flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="px-4 pt-2.5">
        <StageProgressBar
          stage={stage}
          maxStage={maxStage}
          progressCurrent={score}
          progressTarget={minScore}
          unitLabel={isVi ? 'đ' : 'pts'}
          isVi={isVi}
          onSelectStage={(s) => startStage(s, false)}
        />
      </div>

      {/* Board Surface */}
      <div className="relative px-3 py-4 sm:py-5 flex flex-col items-center justify-center min-h-[395px] select-none">
        {/* Soft Ambient Highland Mist */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(253,230,138,0.12),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(52,211,153,0.10),transparent_48%)]" />

        {floatingPraise && (
          <div className="pointer-events-none absolute top-3 z-30 px-4 py-1.5 rounded-xl bg-[#C6A667] text-[#111111] font-extrabold text-xs shadow-lg animate-bounce">
            ✨ {floatingPraise}
          </div>
        )}

        {/* Stacked 3D Bamboo Mahjong Table */}
        <div className="relative w-full max-w-[460px] h-[340px] sm:h-[365px] rounded-2xl bg-[#0A2619]/85 border border-[#C6A667]/25 shadow-inner overflow-hidden">
          {sortedTiles.map((tile) => {
            if (tile.removed) return null;
            const sym = symbolMap[tile.kind] || SYMBOLS[0];
            const free = freeIds.has(tile.id);
            const selected = selectedId === tile.id;
            const hinted = hintIds && (hintIds[0] === tile.id || hintIds[1] === tile.id);

            // Responsive positioning on 12x10 logical canvas
            const leftPct = 8 + tile.x * 7.2 - tile.z * 0.9;
            const topPct = 9 + tile.y * 8.2 - tile.z * 1.6;

            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleTileClick(tile)}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  zIndex: 10 + tile.z * 10 + tile.y,
                  backgroundColor: sym.bg,
                  boxShadow: selected
                    ? '0 0 0 3px #FACC15, 0 8px 18px rgba(0,0,0,0.45)'
                    : hinted
                    ? '0 0 0 3px #34D399, 0 8px 16px rgba(16,185,129,0.45)'
                    : '3px 4px 0px #064E3B, 5px 7px 12px rgba(0,0,0,0.42)',
                }}
                className={`absolute w-[13.6%] h-[18.5%] min-w-[46px] min-h-[54px] rounded-xl border-2 flex flex-col items-center justify-center transition-all duration-150 cursor-pointer ${
                  selected
                    ? 'border-amber-400 -translate-y-1.5 scale-105'
                    : hinted
                    ? 'border-emerald-400 -translate-y-1 animate-pulse'
                    : free
                    ? 'border-[#D6C7A3] hover:-translate-y-1 hover:brightness-105'
                    : 'border-[#94A3B8]/50 brightness-[0.72] cursor-not-allowed'
                }`}
              >
                <span className="text-[8px] font-extrabold tracking-wider opacity-65 leading-none" style={{ color: sym.accent }}>
                  {sym.suit}
                </span>
                <span className="text-xl sm:text-2xl leading-none my-0.5">{sym.emoji}</span>
                <span className="text-[8px] sm:text-[9px] font-bold leading-none truncate max-w-[92%]" style={{ color: sym.accent }}>
                  {isVi ? sym.labelVi : sym.labelEn}
                </span>
              </button>
            );
          })}

          {phase === 'ready' && (
            <div className="absolute inset-0 z-40 bg-[#081C13]/82 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Sparkles className="w-9 h-9 text-[#FDE68A]" />
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#FDE68A]">
                {isVi ? 'ROAR Mạt Chược Chill · Mahjong Solitaire' : 'ROAR Chill Mahjong Solitaire'}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 max-w-sm leading-relaxed">
                {isVi
                  ? 'Chọn 2 quân bài cà phê giống nhau đang mở (không bị đè lên trên & thoáng ít nhất 1 bên trái/phải) để ghép cặp xóa sạch bàn!'
                  : 'Match pairs of free open coffee tiles (uncovered with at least one open left/right side) to clear the Zen board!'}
              </p>
              <button
                type="button"
                onClick={() => startStage(stage, false)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C6A667] hover:bg-[#D9BA7B] text-[#111111] font-extrabold text-sm shadow-lg cursor-pointer transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isVi ? 'Bắt đầu thư giãn' : 'Start Relaxing Play'}</span>
              </button>
            </div>
          )}

          {phase === 'cleared' && (
            <div className="absolute inset-0 z-40 bg-[#081C13]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Trophy className="w-10 h-10 text-[#FDE68A]" />
              <h3 className="font-serif text-2xl font-bold text-[#FDE68A]">
                {isVi ? `Hoàn thành Màn ${stage}!` : `Stage ${stage} Cleared!`}
              </h3>
              <p className="text-sm text-emerald-200 font-semibold">
                {isVi ? `Điểm đạt được: ${score.toLocaleString()} điểm` : `Final Score: ${score.toLocaleString()} pts`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => startStage(stage + 1, true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6A667] hover:bg-[#D9BA7B] text-[#111111] text-xs font-extrabold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isVi ? `Qua Màn ${stage + 1}` : `Next Stage ${stage + 1}`}</span>
                </button>
                <button
                  type="button"
                  disabled={claiming}
                  onClick={() => handleClaimReward(remainingFreeToday <= 0)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#071E14] text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>
                    {isSignedIn
                      ? remainingFreeToday > 0
                        ? isVi
                          ? 'Mở quà thật ngay'
                          : 'Claim Real Reward'
                        : isVi
                        ? `Đổi ${config?.extra_play_cost_points || 20}đ mở quà`
                        : `Use ${config?.extra_play_cost_points || 20} pts`
                      : isVi
                      ? 'Đăng nhập nhận quà'
                      : 'Sign in to Claim'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDemoSpin}
                  className="px-3.5 py-2 rounded-xl border border-white/25 text-xs font-semibold hover:bg-white/10 cursor-pointer"
                >
                  {isVi ? 'Thử mở quà Demo' : 'Demo Prize'}
                </button>
              </div>
              {claimMessage && <p className="text-xs text-amber-300">{claimMessage}</p>}
            </div>
          )}
        </div>

        {/* Bottom Booster Bar */}
        <div className="mt-3 w-full max-w-[460px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleHint}
              disabled={hintsLeft <= 0 || availablePairs.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#FDE68A]" />
              <span>{isVi ? `Gợi ý (${hintsLeft})` : `Hint (${hintsLeft})`}</span>
            </button>
            <button
              type="button"
              onClick={() => handleShuffle(false)}
              disabled={shufflesLeft <= 0 || remainingCount <= 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-emerald-300" />
              <span>{isVi ? `Xáo bài (${shufflesLeft})` : `Shuffle (${shufflesLeft})`}</span>
            </button>
            <button
              type="button"
              onClick={() => startStage(stage, false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isVi ? 'Chơi lại' : 'Reset'}</span>
            </button>
          </div>

          <div className="text-[11px] text-white/70">
            {isVi ? `Cặp đang mở: ${availablePairs.length}` : `Open pairs: ${availablePairs.length}`}
            {isSignedIn && ` · ${userPoints.toLocaleString()} pts`}
          </div>
        </div>
      </div>
    </div>
  );
};
