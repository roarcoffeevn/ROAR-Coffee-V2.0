import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Coins,
  Eye,
  Gift,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';

interface RoarScratchCardGameProps {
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

interface ScratchCardTile {
  symbol: string;
  label: string;
  highlight?: boolean;
}

const CARD_W = 420;
const CARD_H = 260;

function generateScratchBoard(): { tiles: ScratchCardTile[]; headlineVi: string; headlineEn: string } {
  const dnaSets = [
    {
      headlineVi: 'NỔ HŨ BRAND DNA · R – O – A – R!',
      headlineEn: 'BRAND DNA JACKPOT · R – O – A – R!',
      tiles: [
        { symbol: 'R', label: 'ROOTS', highlight: true },
        { symbol: '☕', label: 'PHIN' },
        { symbol: 'O', label: 'ORIGINALITY', highlight: true },
        { symbol: '🐆', label: 'PANTHER' },
        { symbol: 'A', label: 'ARTISTRY', highlight: true },
        { symbol: '🌿', label: 'HIGHLAND' },
        { symbol: 'R', label: 'REFINEMENT', highlight: true },
        { symbol: '🔥', label: 'ROAST' },
        { symbol: '⭐', label: 'ROAR' },
      ],
    },
    {
      headlineVi: 'TRÚNG BỘ 3 BÁO ĐEN SIGNATURE RESERVE!',
      headlineEn: 'TRIPLE BLACK PANTHER RESERVE MATCH!',
      tiles: [
        { symbol: '🐆', label: 'RESERVE', highlight: true },
        { symbol: 'R', label: 'ROOTS' },
        { symbol: '☕', label: 'ROBUSTA' },
        { symbol: '🌿', label: 'ARABICA' },
        { symbol: '🐆', label: 'RESERVE', highlight: true },
        { symbol: 'O', label: 'ORIGINAL' },
        { symbol: '🔥', label: 'CULI S18' },
        { symbol: 'A', label: 'ARTISTRY' },
        { symbol: '🐆', label: 'RESERVE', highlight: true },
      ],
    },
  ];
  return dnaSets[Math.floor(Math.random() * dnaSets.length)];
}

export const RoarScratchCardGame: React.FC<RoarScratchCardGameProps> = ({
  lang,
  config,
  rewards,
  remainingFreeToday,
  isSignedIn,
  userPoints,
  onPlayReal,
  onRequireLogin,
  onDemoResult,
}) => {
  const isVi = lang === 'vi';
  const extraCost = config?.extra_play_cost_points ?? 20;

  const foilCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scratchingRef = useRef(false);
  const scratchedCellsRef = useRef<Set<number>>(new Set());
  const soundTickRef = useRef(0);

  const [board, setBoard] = useState(() => generateScratchBoard());
  const [scratchPct, setScratchPct] = useState<number>(0);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [claimedCard, setClaimedCard] = useState<boolean>(false);
  const [claiming, setClaiming] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showFireworks, setShowFireworks] = useState<boolean>(false);

  const paintGoldFoil = useCallback(() => {
    const canvas = foilCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    grad.addColorStop(0, '#B0893E');
    grad.addColorStop(0.35, '#E7C87E');
    grad.addColorStop(0.65, '#C6A667');
    grad.addColorStop(1, '#9A7228');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Subtle diagonal metallic grain lines
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    for (let x = -CARD_H; x < CARD_W + CARD_H; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + CARD_H, CARD_H);
      ctx.stroke();
    }

    // Center prompt embossed on foil
    ctx.fillStyle = 'rgba(17, 17, 17, 0.72)';
    ctx.font = '900 22px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('R · O · A · R', CARD_W / 2, CARD_H / 2 - 8);
    ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(
      isVi ? 'CÀO LỚP NHŨ VÀNG SĂN QUÀ TẠI ĐÂY' : 'SCRATCH GOLD FOIL HERE TO REVEAL',
      CARD_W / 2,
      CARD_H / 2 + 20
    );
  }, [isVi]);

  useEffect(() => {
    paintGoldFoil();
  }, [paintGoldFoil, board]);

  const finishReveal = useCallback(() => {
    setRevealed(true);
    setScratchPct(100);
    setShowFireworks(true);
    if (soundOn) gameSound.fortuneReveal();
    const canvas = foilCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, CARD_W, CARD_H);
    }
  }, [soundOn]);

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed) return;
    const canvas = foilCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CARD_W;
    const y = ((clientY - rect.top) / rect.height) * CARD_H;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    // Track coarse grid cells (12x8 = 96 cells) for ultra-fast scratch % estimation
    const col = Math.max(0, Math.min(11, Math.floor((x / CARD_W) * 12)));
    const row = Math.max(0, Math.min(7, Math.floor((y / CARD_H) * 8)));
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = row + dr;
        const cc = col + dc;
        if (rr >= 0 && rr < 8 && cc >= 0 && cc < 12) {
          scratchedCellsRef.current.add(rr * 12 + cc);
        }
      }
    }

    const pct = Math.min(100, Math.round((scratchedCellsRef.current.size / 96) * 100));
    setScratchPct(pct);

    soundTickRef.current += 1;
    if (soundOn && soundTickRef.current % 6 === 0) {
      gameSound.rattle();
    }

    if (pct >= 58) {
      finishReveal();
    }
  };

  const resetCard = () => {
    scratchedCellsRef.current = new Set();
    setScratchPct(0);
    setRevealed(false);
    setClaimedCard(false);
    setShowFireworks(false);
    setBoard(generateScratchBoard());
  };

  const handleClaimPrize = async (useExtra = false) => {
    if (!isSignedIn) {
      onRequireLogin();
      return;
    }
    setClaiming(true);
    try {
      const res = await onPlayReal(useExtra, 100);
      if (res?.ok) setClaimedCard(true);
    } finally {
      setClaiming(false);
    }
  };

  const handleDemoClaim = () => {
    if (rewards.length === 0) return;
    onDemoResult(rewards[Math.floor(Math.random() * rewards.length)]);
    setClaimedCard(true);
  };

  return (
    <div className="relative rounded-2xl bg-[#071E14] text-white border border-[#C6A667]/30 p-3 sm:p-5 space-y-4 overflow-hidden">
      <FireworksOverlay active={showFireworks} />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono font-bold text-[#FDE68A]">
            {isVi ? `Đã cào: ${scratchPct}%` : `Scratched: ${scratchPct}%`}
          </span>
          <span className="text-white/25">·</span>
          <span className="text-white/70">
            {isVi ? 'Cào qua 58% để mở khóa thưởng' : 'Scratch past 58% to unlock reward'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
        >
          {soundOn ? <Volume2 className="w-4 h-4 text-[#C6A667]" /> : <VolumeX className="w-4 h-4 text-white/50" />}
        </button>
      </div>

      {/* Scratch Card Stage */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative w-full max-w-[420px] aspect-[420/260] rounded-2xl overflow-hidden border-2 border-[#C6A667]/60 bg-[#0B2A1C] shadow-lg select-none">
          {/* Underneath Prize Grid */}
          <div className="absolute inset-0 p-3 grid grid-cols-3 gap-2">
            {board.tiles.map((tile, idx) => (
              <div
                key={idx}
                className={`rounded-xl border flex flex-col items-center justify-center p-1.5 ${
                  tile.highlight
                    ? 'bg-[#C6A667]/20 border-[#FDE68A] text-[#FDE68A]'
                    : 'bg-white/[0.04] border-white/10 text-white/80'
                }`}
              >
                <span className="text-xl sm:text-2xl font-black leading-none">{tile.symbol}</span>
                <span className="text-[9px] font-mono font-bold tracking-wider mt-1 opacity-90">{tile.label}</span>
              </div>
            ))}
          </div>

          {/* Interactive Gold Foil Canvas */}
          <canvas
            ref={foilCanvasRef}
            width={CARD_W}
            height={CARD_H}
            onPointerDown={(e) => {
              scratchingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!scratchingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              scratchingRef.current = false;
            }}
            onPointerCancel={() => {
              scratchingRef.current = false;
            }}
            className={`absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing transition-opacity duration-300 ${
              revealed ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          />
        </div>

        {/* Action Buttons */}
        <div className="w-full max-w-[420px] flex flex-wrap items-center gap-2">
          {!revealed ? (
            <button
              type="button"
              onClick={finishReveal}
              className="flex-1 h-11 px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-[#C6A667]/40 text-[#FDE68A] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>{isVi ? 'Cào nhanh toàn bộ thẻ' : 'Reveal Full Card'}</span>
            </button>
          ) : (
            <>
              <div className="w-full text-center text-sm font-extrabold text-[#FDE68A] py-1">
                {isVi ? board.headlineVi : board.headlineEn}
              </div>

              {!claimedCard ? (
                isSignedIn ? (
                  remainingFreeToday > 0 ? (
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => handleClaimPrize(false)}
                      className="flex-1 h-11 px-4 rounded-xl bg-[#C6A667] hover:bg-[#d8b874] text-[#111111] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      <span>{claiming ? (isVi ? 'Đang nhận quà...' : 'Claiming...') : isVi ? 'Nhận Lộc Thẻ Cào Miễn Phí' : 'Claim Free Scratch Prize'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={claiming || userPoints < extraCost}
                      onClick={() => handleClaimPrize(true)}
                      className="flex-1 h-11 px-4 rounded-xl bg-[#C6A667] hover:bg-[#d8b874] disabled:opacity-50 text-[#111111] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Coins className="w-4 h-4" />
                      <span>{isVi ? `Đổi ${extraCost} điểm cào thưởng` : `Use ${extraCost} pts to Claim`}</span>
                    </button>
                  )
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onRequireLogin}
                      className="flex-1 h-11 px-4 rounded-xl bg-[#C6A667] hover:bg-[#d8b874] text-[#111111] font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      <span>{isVi ? 'Đăng nhập nhận quà thật' : 'Sign In to Claim'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoClaim}
                      className="h-11 px-3.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C6A667]" />
                      <span>{isVi ? 'Thử mở quà' : 'Demo Prize'}</span>
                    </button>
                  </>
                )
              ) : null}

              <button
                type="button"
                onClick={resetCard}
                className="h-11 px-4 rounded-xl bg-white/12 hover:bg-white/20 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isVi ? 'Thẻ mới' : 'New Card'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
