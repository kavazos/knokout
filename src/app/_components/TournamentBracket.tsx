"use client";

import React from "react";

const SLOT_HEIGHT = 150; // Увеличил высоту для кнопок управления
const SLOT_WIDTH = 240;
const ROUND_GAP = 80;
const PADDING = 20;

interface BracketProps {
  tournament: any;
  isAdmin: boolean;
  tempScores: Record<string, { s1: number; s2: number }>;
  handleScoreChange: (matchId: string, player: "s1" | "s2", value: string) => void;
  onUpdateMatch: (match: any) => void;
  isUpdating: boolean;
  manualWinner: Record<string, string | null>;
  setManualWinner: React.Dispatch<React.SetStateAction<Record<string, string | null>>>;
}

export const TournamentBracket = ({ 
  tournament, 
  isAdmin, 
  tempScores, 
  handleScoreChange, 
  onUpdateMatch,
  isUpdating,
  manualWinner,
  setManualWinner
}: BracketProps) => {
  const rounds = tournament.rounds || [];

  const getMatchCoords = (roundIdx: number, matchIdx: number) => {
    const x = PADDING + roundIdx * (SLOT_WIDTH + ROUND_GAP);
    const groupSize = Math.pow(2, roundIdx);
    const y = PADDING + (matchIdx * groupSize * SLOT_HEIGHT) + (groupSize * SLOT_HEIGHT / 2) - (110 / 2);
    return { x, y };
  };

  if (!rounds.length) return null;

  return (
    <div className="bg-[#111125]/50 border border-white/5 rounded-[3rem] p-8 overflow-x-auto custom-scrollbar">
      <svg
        width={rounds.length * (SLOT_WIDTH + ROUND_GAP) + PADDING * 2}
        height={Math.max(600, (rounds[0]?.matches.length || 0) * SLOT_HEIGHT + PADDING * 2)}
        className="overflow-visible"
      >
        {/* Линии */}
        {rounds.map((round: any, rIdx: number) => {
          if (rIdx === rounds.length - 1) return null;
          return round.matches.map((match: any, mIdx: number) => {
            const start = getMatchCoords(rIdx, mIdx);
            const nextMatchIdx = Math.floor(mIdx / 2);
            const end = getMatchCoords(rIdx + 1, nextMatchIdx);

            const startX = start.x + SLOT_WIDTH;
            const startY = start.y + 45;
            const endX = end.x;
            const endY = end.y + 45;
            const midX = startX + ROUND_GAP / 2;

            return (
              <path
                key={`line-${match.id}`}
                d={`M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`}
                fill="none"
                stroke="rgba(168, 85, 247, 0.2)"
                strokeWidth="2"
              />
            );
          });
        })}

        {/* Карточки */}
        {rounds.map((round: any, rIdx: number) => (
          <g key={round.id}>
            {round.matches.map((match: any, mIdx: number) => {
              const { x, y } = getMatchCoords(rIdx, mIdx);
              const mScore = tempScores[match.id] ?? { s1: match.score1, s2: match.score2 };
              const isDraw = mScore.s1 === mScore.s2 && (mScore.s1 > 0 || mScore.s2 > 0);

              return (
                <foreignObject key={match.id} x={x} y={y} width={SLOT_WIDTH} height={isAdmin && !match.isFinished ? 160 : 90}>
                  <div className={`
                    bg-[#1a1a2e] border rounded-2xl p-3 flex flex-col gap-2 transition-all
                    ${match.isFinished ? "border-green-500/30" : "border-white/10"}
                  `}>
                    {/* Игрок 1 */}
                    <div className={`flex justify-between items-center text-[11px] font-bold ${match.winnerId === match.player1Id ? "text-green-400" : "text-slate-300"}`}>
                      <span className="truncate w-32">{match.player1?.user.lastName || "???"}</span>
                      {isAdmin && !match.isFinished ? (
                        <input 
                          type="number"
                          className="w-10 bg-purple-500/20 border border-purple-500/40 rounded text-center text-white p-0.5"
                          value={mScore.s1}
                          onChange={(e) => handleScoreChange(match.id, "s1", e.target.value)}
                        />
                      ) : (
                        <span className="font-mono bg-white/5 px-2 py-0.5 rounded">{match.score1}</span>
                      )}
                    </div>

                    <div className="h-[1px] bg-white/5 w-full" />

                    {/* Игрок 2 */}
                    <div className={`flex justify-between items-center text-[11px] font-bold ${match.winnerId === match.player2Id ? "text-green-400" : "text-slate-300"}`}>
                      <span className="truncate w-32">{match.player2?.user.lastName || "???"}</span>
                      {isAdmin && !match.isFinished ? (
                        <input 
                          type="number"
                          className="w-10 bg-purple-500/20 border border-purple-500/40 rounded text-center text-white p-0.5"
                          value={mScore.s2}
                          onChange={(e) => handleScoreChange(match.id, "s2", e.target.value)}
                        />
                      ) : (
                        <span className="font-mono bg-white/5 px-2 py-0.5 rounded">{match.score2}</span>
                      )}
                    </div>

                    {/* Кнопка сохранения (только для админа) */}
                    {isAdmin && !match.isFinished && (
                      <div className="mt-1 space-y-2">
                        {isDraw && (
                          <div className="flex gap-1">
                            <button 
                              onClick={() => setManualWinner(prev => ({ ...prev, [match.id]: match.player1Id }))}
                              className={`flex-1 text-[8px] p-1 rounded border ${manualWinner[match.id] === match.player1Id ? "bg-purple-500 border-purple-500" : "bg-white/5 border-white/10 text-slate-400"}`}
                            >
                              Победа 1
                            </button>
                            <button 
                              onClick={() => setManualWinner(prev => ({ ...prev, [match.id]: match.player2Id }))}
                              className={`flex-1 text-[8px] p-1 rounded border ${manualWinner[match.id] === match.player2Id ? "bg-purple-500 border-purple-500" : "bg-white/5 border-white/10 text-slate-400"}`}
                            >
                              Победа 2
                            </button>
                          </div>
                        )}
                        <button 
                          disabled={isUpdating || (isDraw && !manualWinner[match.id])}
                          onClick={() => onUpdateMatch(match)}
                          className="w-full py-1.5 bg-green-500/20 hover:bg-green-500/40 text-green-400 border border-green-500/20 rounded-lg text-[9px] font-black uppercase transition-all disabled:opacity-20"
                        >
                          {isUpdating ? "..." : "OK"}
                        </button>
                      </div>
                    )}
                  </div>
                </foreignObject>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
};