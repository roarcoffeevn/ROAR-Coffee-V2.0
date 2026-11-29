import React, { useCallback, useEffect, useState } from 'react';
import {
  Brain,
  Gift,
  Lightbulb,
  Music,
  RotateCcw,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameConfigRecord, GameRewardRecord } from '../../lib/gamesCatalog';
import { FireworksOverlay } from './FireworksOverlay';
import { gameSound } from './RoarGamesSound';

interface RoarChessGameProps {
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

const SIZE = 13;
type Cell = 0 | 1 | 2; // 0 empty, 1 player (dark espresso), 2 AI (cream/gold)
type Difficulty = 'chill' | 'pro' | 'master';

const DIRS: Array<[number, number]> = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

function checkWin(board: Cell[][], r: number, c: number, who: Cell): Array<[number, number]> | null {
  for (const [dr, dc] of DIRS) {
    const line: Array<[number, number]> = [[r, c]];
    for (let step = 1; step < 5; step++) {
      const nr = r + dr * step;
      const nc = c + dc * step;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === who) line.push([nr, nc]);
      else break;
    }
    for (let step = 1; step < 5; step++) {
      const nr = r - dr * step;
      const nc = c - dc * step;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === who) line.push([nr, nc]);
      else break;
    }
    if (line.length >= 5) return line;
  }
  return null;
}

function evaluateCell(board: Cell[][], r: number, c: number, who: Cell): number {
  let total = 0;
  for (const [dr, dc] of DIRS) {
    let count = 1;
    let openEnds = 0;
    for (const dir of [1, -1]) {
      let step = 1;
      while (step < 5) {
        const nr = r + dr * step * dir;
        const nc = c + dc * step * dir;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) break;
        if (board[nr][nc] === who) {
          count++;
          step++;
        } else if (board[nr][nc] === 0) {
          openEnds++;
          break;
        } else {
          break;
        }
      }
    }
    if (count >= 5) total += 100000;
    else if (count === 4 && openEnds === 2) total += 15000;
    else if (count === 4 && openEnds === 1) total += 3200;
    else if (count === 3 && openEnds === 2) total += 1800;
    else if (count === 3 && openEnds === 1) total += 280;
    else if (count === 2 && openEnds === 2) total += 160;
    else if (count === 2 && openEnds === 1) total += 30;
    else total += 4;
  }
  return total;
}

function pickBestMove(board: Cell[][], who: Cell, difficulty: Difficulty): [number, number] {
  const opp: Cell = who === 1 ? 2 : 1;
  const candidates: Array<{ r: number; c: number; val: number }> = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== 0) continue;
      // Only check cells near existing stones or center
      let hasNeighbor = false;
      for (let dr = -2; dr <= 2 && !hasNeighbor; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] !== 0) {
            hasNeighbor = true;
            break;
          }
        }
      }
      if (!hasNeighbor) continue;
      const atk = evaluateCell(board, r, c, who);
      const def = evaluateCell(board, r, c, opp);
      const centerBonus = 12 - Math.abs(r - 6) - Math.abs(c - 6);
      const defWeight = difficulty === 'chill' ? 0.78 : difficulty === 'pro' ? 1.05 : 1.18;
      const jitter = difficulty === 'chill' ? Math.random() * 140 : difficulty === 'pro' ? Math.random() * 25 : 0;
      candidates.push({ r, c, val: atk * 1.12 + def * defWeight + centerBonus + jitter });
    }
  }
  if (!candidates.length) return [6, 6];
  candidates.sort((a, b) => b.val - a.val);
  return [candidates[0].r, candidates[0].c];
}

function createEmptyBoard(): Cell[][] {
  return Array.from({ length: SIZE }, () => Array<Cell>(SIZE).fill(0));
}

export const RoarChessGame: React.FC<RoarChessGameProps> = ({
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
  const minScore = Number(config?.min_score_to_win || 300);

  const [board, setBoard] = useState<Cell[][]>(() => createEmptyBoard());
  const [history, setHistory] = useState<Array<[number, number, Cell]>>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>('pro');
  const [winner, setWinner] = useState<0 | 1 | 2 | 3>(0); // 3 = draw
  const [winLine, setWinLine] = useState<Array<[number, number]>>([]);
  const [hintCell, setHintCell] = useState<[number, number] | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => Math.max(0, savedProgress?.best_score || 0));
  const [muted, setMuted] = useState(gameSound.muted);
  const [bgmOn, setBgmOn] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState<string | null>(null);
  const [showFireworks, setShowFireworks] = useState(false);

  useEffect(() => {
    return () => {
      if (gameSound.getActiveBgmTrack() === 'chess') gameSound.stopGameBgm();
    };
  }, []);

  const resetGame = useCallback((diff?: Difficulty) => {
    if (diff) setDifficulty(diff);
    setBoard(createEmptyBoard());
    setHistory([]);
    setWinner(0);
    setWinLine([]);
    setHintCell(null);
    setAiThinking(false);
    setClaimMessage(null);
    setShowFireworks(false);
    gameSound.gomokuStone(true);
  }, []);

  const handleCellClick = (r: number, c: number) => {
    if (winner !== 0 || aiThinking || board[r][c] !== 0) return;

    const next = board.map((row) => [...row]);
    next[r][c] = 1;
    const nextHist: Array<[number, number, Cell]> = [...history, [r, c, 1]];
    setBoard(next);
    setHistory(nextHist);
    setHintCell(null);
    gameSound.gomokuStone(true);

    const playerWin = checkWin(next, r, c, 1);
    if (playerWin) {
      const mult = difficulty === 'master' ? 2 : difficulty === 'pro' ? 1.4 : 1;
      const earned = Math.round((320 + Math.max(0, 60 - nextHist.length) * 5) * mult);
      const totalScore = score + earned;
      setWinner(1);
      setWinLine(playerWin);
      setStreak((s) => s + 1);
      setScore(totalScore);
      setShowFireworks(true);
      gameSound.victoryFanfare();
      if (totalScore > bestScore) {
        setBestScore(totalScore);
        onSaveProgress?.({
          currentLevel: streak + 2,
          maxLevel: Math.max(savedProgress?.max_level || 1, streak + 2),
          bestScore: totalScore,
        });
      }
      return;
    }

    if (nextHist.length >= SIZE * SIZE) {
      setWinner(3);
      return;
    }

    setAiThinking(true);
    window.setTimeout(() => {
      const [ar, ac] = pickBestMove(next, 2, difficulty);
      const afterAi = next.map((row) => [...row]);
      afterAi[ar][ac] = 2;
      const histAfterAi: Array<[number, number, Cell]> = [...nextHist, [ar, ac, 2]];
      setBoard(afterAi);
      setHistory(histAfterAi);
      setAiThinking(false);
      gameSound.gomokuStone(false);

      const aiWin = checkWin(afterAi, ar, ac, 2);
      if (aiWin) {
        setWinner(2);
        setWinLine(aiWin);
        setStreak(0);
        gameSound.gameOver();
      } else if (histAfterAi.length >= SIZE * SIZE) {
        setWinner(3);
      }
    }, 260);
  };

  const handleUndo = () => {
    if (aiThinking || history.length < 2 || winner !== 0) return;
    const trimmed = history.slice(0, -2);
    const next = createEmptyBoard();
    for (const [r, c, who] of trimmed) next[r][c] = who;
    setBoard(next);
    setHistory(trimmed);
    setHintCell(null);
    gameSound.flip();
  };

  const handleHint = () => {
    if (winner !== 0 || aiThinking) return;
    const [hr, hc] = pickBestMove(board, 1, 'master');
    setHintCell([hr, hc]);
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

  const lastMove = history[history.length - 1];
  const winSet = new Set(winLine.map(([r, c]) => `${r}-${c}`));

  return (
    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#2A1C12] via-[#3A2618] to-[#21150D] text-[#F8F5EF] border border-[#C6A667]/35 shadow-lg">
      <FireworksOverlay active={showFireworks} />

      {/* Top Café Lounge Bar */}
      <div className="px-4 py-3 bg-black/25 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#FDE68A]">
            <Trophy className="w-4 h-4" />
            <span className="font-mono">{score.toLocaleString()}</span>
            <span className="text-white/55 font-normal">/ {minScore}đ</span>
          </span>
          <span className="text-emerald-300 font-semibold">
            {isVi ? `Chuỗi thắng: ${streak}` : `Win Streak: ${streak}`}
          </span>
          <div className="inline-flex items-center gap-1 bg-white/10 rounded-lg p-0.5">
            {([
              ['chill', isVi ? 'Thư giãn' : 'Chill'],
              ['pro', isVi ? 'Cao thủ' : 'Pro'],
              ['master', isVi ? 'Đại sư' : 'Master'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => resetGame(key)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer transition ${
                  difficulty === key ? 'bg-[#C6A667] text-[#111111]' : 'text-white/75 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const on = gameSound.toggleGameBgm('chess');
              setBgmOn(on);
              setMuted(gameSound.muted);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
              bgmOn ? 'bg-[#C6A667] text-[#111111] border-[#FDE68A]' : 'bg-white/10 text-white border-white/15'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{isVi ? 'Jazz Café' : 'Café Jazz'}</span>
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

      {/* Wooden Goban Board */}
      <div className="p-3 sm:p-5 flex flex-col items-center">
        <div className="mb-2.5 flex items-center justify-between w-full max-w-[420px] text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full bg-[#1B120B] border-2 border-[#C6A667] inline-block" />
            <span className="font-bold">{isVi ? 'Bạn (Quân Đen Espresso)' : 'You (Espresso Stone)'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-amber-200">
              {aiThinking ? (isVi ? 'ROAR AI đang nghĩ...' : 'ROAR AI thinking...') : isVi ? 'ROAR AI (Quân Kem)' : 'ROAR AI (Cream)'}
            </span>
            <span className="w-3.5 h-3.5 rounded-full bg-[#FEF3C7] border-2 border-[#B45309] inline-block" />
          </div>
        </div>

        <div className="relative w-full max-w-[420px] aspect-square rounded-2xl p-2 sm:p-3 bg-gradient-to-br from-[#D8A86C] via-[#C69253] to-[#A67439] border-4 border-[#6B4423] shadow-2xl">
          <div
            className="grid w-full h-full"
            style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
          >
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;
                const isWin = winSet.has(`${r}-${c}`);
                const isHint = hintCell && hintCell[0] === r && hintCell[1] === c;
                const isStar =
                  (r === 3 || r === 9) && (c === 3 || c === 9) || (r === 6 && c === 6);

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    aria-label={`Row ${r + 1} Col ${c + 1}`}
                    className="relative flex items-center justify-center cursor-pointer group focus-visible:outline-none"
                  >
                    {/* Crisp wooden board grid lines */}
                    <span className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] bg-[#5C3A1E]/65" />
                    <span className="pointer-events-none absolute inset-y-0 left-1/2 w-[1px] bg-[#5C3A1E]/65" />
                    {isStar && cell === 0 && (
                      <span className="pointer-events-none w-1.5 h-1.5 rounded-full bg-[#5C3A1E]/80 z-0" />
                    )}

                    {/* Hover ghost preview */}
                    {cell === 0 && winner === 0 && !aiThinking && (
                      <span className="pointer-events-none w-[74%] h-[74%] rounded-full bg-[#1B120B]/0 group-hover:bg-[#1B120B]/30 transition-colors z-10" />
                    )}

                    {/* Hint beacon */}
                    {isHint && cell === 0 && (
                      <span className="pointer-events-none absolute w-[76%] h-[76%] rounded-full border-2 border-emerald-300 bg-emerald-400/35 animate-ping z-10" />
                    )}

                    {/* Stone */}
                    {cell !== 0 && (
                      <span
                        className={`relative z-20 w-[82%] h-[82%] rounded-full shadow-md transition-transform ${
                          cell === 1
                            ? 'bg-gradient-to-br from-[#3F2A1D] via-[#1C120B] to-[#0A0705] border border-[#C6A667]/60'
                            : 'bg-gradient-to-br from-[#FFFBEB] via-[#FDE68A] to-[#D97706] border border-[#92400E]/40'
                        } ${isWin ? 'ring-2 ring-emerald-300 scale-110' : isLast ? 'ring-2 ring-amber-300' : ''}`}
                      >
                        <span className="absolute top-[16%] left-[20%] w-[26%] h-[20%] rounded-full bg-white/35" />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {winner !== 0 && (
            <div className="absolute inset-0 z-30 bg-[#1B110A]/86 backdrop-blur-[2px] rounded-xl flex flex-col items-center justify-center p-5 text-center space-y-3">
              <Brain className="w-9 h-9 text-[#FDE68A]" />
              <h3 className="font-serif text-2xl font-bold text-[#FDE68A]">
                {winner === 1
                  ? isVi
                    ? 'Chiến thắng tuyệt đối 5 quân!'
                    : 'Brilliant 5-in-a-Row Victory!'
                  : winner === 2
                  ? isVi
                    ? 'ROAR AI thắng ván này!'
                    : 'ROAR AI Won This Round!'
                  : isVi
                  ? 'Hòa cờ bất phân thắng bại!'
                  : 'Draw Match!'}
              </h3>
              <p className="text-xs sm:text-sm text-amber-100/85">
                {isVi ? `Tổng điểm hiện tại: ${score.toLocaleString()} điểm` : `Current Score: ${score.toLocaleString()} pts`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => resetGame()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6A667] text-[#111111] text-xs font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Chơi ván mới' : 'New Match'}</span>
                </button>
                {winner === 1 && (
                  <button
                    type="button"
                    disabled={claiming}
                    onClick={() => handleClaimReward(remainingFreeToday <= 0)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-[#071E14] text-xs font-extrabold cursor-pointer disabled:opacity-60"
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

        {/* Bottom Controls */}
        <div className="mt-3 w-full max-w-[420px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length < 2 || winner !== 0 || aiThinking}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>{isVi ? 'Đi lại' : 'Undo'}</span>
            </button>
            <button
              type="button"
              onClick={handleHint}
              disabled={winner !== 0 || aiThinking}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#FDE68A]" />
              <span>{isVi ? 'Gợi ý nước đi' : 'AI Hint'}</span>
            </button>
            <button
              type="button"
              onClick={() => resetGame()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isVi ? 'Ván mới' : 'Reset'}</span>
            </button>
          </div>
          <span className="text-[11px] text-white/65">
            {isVi ? 'Ghép 5 quân thẳng hàng để thắng' : 'Connect 5 stones in a row'}
            {isSignedIn && ` · ${userPoints.toLocaleString()} pts`}
          </span>
        </div>
      </div>
    </div>
  );
};
