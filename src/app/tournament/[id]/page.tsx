"use client";

import { useParams } from "next/navigation";
import { api } from "~/trpc/react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";

export default function TournamentPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.email === "admin123@gmail.com";

  const params = useParams();
  const id = params?.id as string;
  const utils = api.useUtils();

  const [tempScores, setTempScores] = useState<Record<string, { s1: number; s2: number }>>({});
  const [manualWinner, setManualWinner] = useState<Record<string, string | null>>({});

  const { data: t, isLoading } = api.tournament.getById.useQuery({ id }, { enabled: !!id });

  const join = api.tournament.join.useMutation({
    onSuccess: () => void utils.tournament.getById.invalidate({ id }),
    onError: (e) => alert(e.message),
  });

  const updateMatch = api.tournament.updateMatchResult.useMutation({
    onSuccess: () => {
      void utils.tournament.getById.invalidate({ id });
      alert("Данные матча обновлены!");
    },
    onError: (e) => alert(e.message),
  });

  // ── НОВОЕ: мутация кика ──────────────────────────────────────────────────
  const kickParticipant = api.tournament.kickParticipant.useMutation({
    onSuccess: () => void utils.tournament.getById.invalidate({ id }),
    onError: (e) => alert(e.message),
  });

  const handleKick = (participantId: string, userName: string) => {
    if (confirm(`Снять «${userName}» с турнира?`)) {
      kickParticipant.mutate({ participantId, tournamentId: id });
    }
  };
  // ────────────────────────────────────────────────────────────────────────

  if (isLoading || !t) {
    return (
      <div className="p-12 text-white bg-[#1a1a2e] min-h-screen font-black uppercase italic animate-pulse">
        Синхронизация данных...
      </div>
    );
  }

  const isParticipant = t.participants.some(p => p.userId === session?.user?.id);

  const handleScoreChange = (matchId: string, player: "s1" | "s2", value: string) => {
    const numValue = Math.max(0, parseInt(value) || 0);
    setTempScores(prev => ({
      ...prev,
      [matchId]: {
        ...(prev[matchId] ?? { s1: 0, s2: 0 }),
        [player]: numValue
      }
    }));
    if (manualWinner[matchId]) {
      setManualWinner(prev => ({ ...prev, [matchId]: null }));
    }
  };

  return (
    <main className="min-h-screen bg-[#1a1a2e] p-8 md:p-12 text-white font-sans">
      <div className="max-w-7xl mx-auto">
        <Link href="/" className="text-slate-500 hover:text-purple-400 text-[10px] font-black uppercase tracking-[0.2em] mb-12 inline-block transition-colors">
          ← Все турниры
        </Link>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-16">
          <div>
            <h1 className="text-6xl font-black italic uppercase tracking-tighter leading-none mb-4">{t.name}</h1>
            <div className="flex gap-3">
              <span className="bg-purple-500/10 border border-purple-500/20 px-4 py-1.5 rounded-xl text-[10px] font-black text-purple-400 uppercase tracking-widest">{t.gridType}</span>
              <span className="bg-blue-500/10 border border-blue-500/20 px-4 py-1.5 rounded-xl text-[10px] font-black text-blue-400 uppercase tracking-widest">Тай-брейк: {t.tieBreakType}</span>
              <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                t.status === "REGISTRATION" ? "bg-green-500/10 border-green-500/20 text-green-400" :
                t.status === "FINISHED" ? "bg-slate-500/10 border-slate-500/20 text-slate-400" :
                "bg-blue-500/10 border-blue-500/20 text-blue-400"
              }`}>
                {t.status === "REGISTRATION" ? "Регистрация" : t.status === "FINISHED" ? "Завершен" : "В процессе"}
              </span>
            </div>
          </div>

          {t.status === "REGISTRATION" && (
            <div className="transition-all">
              {isParticipant ? (
                <div className="bg-white/5 border border-white/10 px-10 py-5 rounded-[2rem] flex items-center gap-3">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
                  <span className="text-purple-400 font-black uppercase tracking-widest text-sm italic">Вы участвуете</span>
                </div>
              ) : (
                <button
                  onClick={() => join.mutate({ tournamentId: id })}
                  disabled={join.isPending}
                  className="bg-purple-600 hover:bg-purple-500 px-10 py-5 rounded-[2rem] font-black uppercase tracking-widest shadow-2xl shadow-purple-500/40 transition-all hover:scale-105 active:scale-95 text-sm disabled:opacity-50"
                >
                  {join.isPending ? "Вход..." : "Вступить в бой"}
                </button>
              )}
            </div>
          )}
        </div>

        {t.status === "REGISTRATION" ? (
          <div className="bg-[#252545]/40 border border-white/5 rounded-[3rem] p-12 backdrop-blur-sm">
            <p className="text-slate-500 font-black uppercase tracking-[0.3em] mb-6 text-xs text-center">
              Участники ({t.participants.length} / {t.participantsLimit})
            </p>

            {/* ── НОВОЕ: список участников с кнопкой кика для админа ── */}
            <div className="flex flex-col gap-3 max-w-xl mx-auto">
              {t.participants.map((p, i) => (
                <div
                  key={p.id}
                  className="bg-white/5 px-6 py-3 rounded-2xl border border-white/10 flex items-center gap-3"
                >
                  <span className="text-purple-500/50 text-[10px] font-black shrink-0">
                    #0{i + 1}
                  </span>
                  <span className="font-bold flex-1">
                    {p.user.name} {p.user.lastName}
                  </span>
                  <span className="text-purple-400/50 text-sm">
                    {p.frozenRating} MMR
                  </span>

                  {/* Кнопка кика — видна только администратору */}
                  {isAdmin && (
                    <button
                      onClick={() => handleKick(p.id, `${p.user.name ?? ""} ${p.user.lastName ?? ""}`)}
                      disabled={kickParticipant.isPending}
                      className="ml-2 text-[10px] font-black uppercase tracking-widest text-red-400 hover:text-red-300 hover:bg-red-400/10 px-3 py-1.5 rounded-xl border border-red-400/20 hover:border-red-400/40 transition-all disabled:opacity-40"
                    >
                      ✕ Снять
                    </button>
                  )}
                </div>
              ))}
            </div>
            {/* ───────────────────────────────────────────────────────── */}
          </div>
        ) : (
          <div className="flex gap-12 overflow-x-auto pb-20 custom-scrollbar">
            {t.rounds?.map((round) => (
              <div key={round.id} className="w-80 flex-shrink-0">
                <h2 className="text-[10px] font-black uppercase text-purple-400/50 mb-8 tracking-[0.4em] ml-4 italic">Раунд {round.number}</h2>
                <div className="space-y-8">
                  {round.matches?.map((match) => {
                    const matchScores = tempScores[match.id] ?? { s1: match.score1, s2: match.score2 };
                    const isDraw = matchScores.s1 === matchScores.s2 && (matchScores.s1 > 0 || matchScores.s2 > 0);

                    return (
                      <div key={match.id} className={`bg-[#252545]/60 border p-6 rounded-[2.5rem] transition-all ${match.isFinished ? "border-green-500/20" : "border-white/5"}`}>
                        <div className="space-y-4">
                          <div className="flex justify-between items-center">
                            <span className={`font-bold ${match.winnerId === match.player1Id ? "text-green-400" : "text-slate-300"}`}>
                              {match.player1?.user.lastName ?? "???"}
                            </span>
                            {isAdmin && !match.isFinished ? (
                              <input
                                type="number"
                                className="w-12 bg-white/5 border border-white/10 rounded-lg text-center font-black text-purple-400 p-1"
                                value={matchScores.s1}
                                onChange={(e) => handleScoreChange(match.id, "s1", e.target.value)}
                              />
                            ) : (
                              <span className="font-mono font-black text-xl">{match.score1}</span>
                            )}
                          </div>

                          <div className="h-[1px] bg-white/5 w-full" />

                          <div className="flex justify-between items-center">
                            <span className={`font-bold ${match.winnerId === match.player2Id ? "text-green-400" : "text-slate-300"}`}>
                              {match.player2?.user.lastName ?? "???"}
                            </span>
                            {isAdmin && !match.isFinished ? (
                              <input
                                type="number"
                                className="w-12 bg-white/5 border border-white/10 rounded-lg text-center font-black text-purple-400 p-1"
                                value={matchScores.s2}
                                onChange={(e) => handleScoreChange(match.id, "s2", e.target.value)}
                              />
                            ) : (
                              <span className="font-mono font-black text-xl">{match.score2}</span>
                            )}
                          </div>
                        </div>

                        {!match.isFinished && isAdmin && (
                          <div className="mt-6 space-y-4">
                            {isDraw && (
                              <div className="bg-purple-500/5 border border-purple-500/20 rounded-2xl p-4 transition-all">
                                <p className="text-[9px] font-black uppercase text-purple-400 mb-3 text-center tracking-widest">
                                  {t.tieBreakType === "Blitz"
                                    ? "Ничья! Кто выиграл доп. партию?"
                                    : `Ничья! Система применит тай-брейк: ${t.tieBreakType}`}
                                </p>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setManualWinner(prev => ({ ...prev, [match.id]: match.player1Id }))}
                                    className={`flex-1 py-2 rounded-xl text-[10px] font-bold transition-all border ${
                                      manualWinner[match.id] === match.player1Id
                                      ? "bg-purple-500 border-purple-500 text-white"
                                      : "bg-white/5 border-white/10 text-slate-400 hover:border-purple-500/40"
                                    }`}
                                  >
                                    {match.player1?.user.lastName}
                                  </button>
                                  <button
                                    onClick={() => setManualWinner(prev => ({ ...prev, [match.id]: match.player2Id }))}
                                    className={`flex-1 py-2 rounded-xl text-[10px] font-bold transition-all border ${
                                      manualWinner[match.id] === match.player2Id
                                      ? "bg-purple-500 border-purple-500 text-white"
                                      : "bg-white/5 border-white/10 text-slate-400 hover:border-purple-500/40"
                                    }`}
                                  >
                                    {match.player2?.user.lastName}
                                  </button>
                                </div>
                                {t.tieBreakType !== "Blitz" && !manualWinner[match.id] && (
                                  <p className="text-[8px] text-slate-500 mt-2 text-center italic uppercase tracking-tighter">
                                    * Можно не выбирать, система определит сама
                                  </p>
                                )}
                              </div>
                            )}

                            <button
                              onClick={() => {
                                const finalS1 = matchScores.s1;
                                const finalS2 = matchScores.s2;
                                let winnerId = finalS1 > finalS2 ? match.player1Id : match.player2Id;
                                if (finalS1 === finalS2) {
                                  winnerId = manualWinner[match.id] || null;
                                }
                                updateMatch.mutate({
                                  matchId: match.id,
                                  score1: finalS1,
                                  score2: finalS2,
                                  isFinished: true,
                                  winnerId: winnerId
                                });
                              }}
                              disabled={updateMatch.isPending || (t.tieBreakType === "Blitz" && isDraw && !manualWinner[match.id])}
                              className="w-full py-4 bg-green-500/10 text-green-400 rounded-2xl text-[10px] font-black uppercase border border-green-500/10 hover:bg-green-500/20 transition-all disabled:opacity-20 disabled:cursor-not-allowed"
                            >
                              {updateMatch.isPending ? "Загрузка..." : "Завершить матч"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
