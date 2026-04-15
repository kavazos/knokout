"use client";

import { api } from "~/trpc/react";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function LeaderboardPage() {
  const { data: players, isLoading } = api.tournament.getLeaderboard.useQuery();
  const { data: session } = useSession();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#1a1a2e] flex items-center justify-center">
        <p className="text-white/30 text-xs font-black uppercase tracking-[0.3em] animate-pulse">
          Загрузка рейтинга...
        </p>
      </main>
    );
  }

  const top3 = players?.slice(0, 3) ?? [];
  const rest = players?.slice(3) ?? [];

  const medals = ["🥇", "🥈", "🥉"];

  const medalStyle: Record<number, { card: string; mmr: string }> = {
    0: {
      card: "bg-yellow-400/10 border border-yellow-400/30",
      mmr: "text-yellow-400",
    },
    1: {
      card: "bg-slate-300/10 border border-slate-300/20",
      mmr: "text-slate-300",
    },
    2: {
      card: "bg-amber-600/10 border border-amber-600/20",
      mmr: "text-amber-500",
    },
  };

  return (
    <main className="min-h-screen bg-[#1a1a2e] p-8 md:p-12 text-white font-sans">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="text-slate-500 hover:text-purple-400 text-[10px] font-black uppercase tracking-[0.2em] mb-12 inline-block transition-colors"
        >
          ← Все турниры
        </Link>

        <h1 className="text-6xl font-black italic uppercase tracking-tighter leading-none mb-2">
          ЛИДЕРБОРД
        </h1>
        <p className="text-purple-400 text-[10px] font-black uppercase tracking-[0.3em] mb-14">
          Рейтинг всех игроков
        </p>

        {/* ── Топ 3 ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          {top3.map((player, i) => {
            const isMe = player.id === session?.user?.id;
            return (
              <div
                key={player.id}
                className={`rounded-[2rem] p-7 flex flex-col gap-4 transition-all ${medalStyle[i]!.card} ${
                  isMe ? "ring-2 ring-purple-500 ring-offset-2 ring-offset-[#1a1a2e]" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{medals[i]}</span>
                  <span className="text-white/20 text-[10px] font-black uppercase tracking-widest">
                    #{i + 1}
                  </span>
                </div>

                <div>
                  <p className="text-xl font-black uppercase tracking-tight leading-none">
                    {player.name ?? "—"} {player.lastName ?? ""}
                  </p>
                  {isMe && (
                    <span className="text-[10px] text-purple-400 font-black uppercase tracking-widest mt-1 block">
                      ВЫ
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 mt-1">
                  <div>
                    <p className="text-white/30 text-[9px] uppercase tracking-widest font-black mb-1">MMR</p>
                    <p className={`text-2xl font-black ${medalStyle[i]!.mmr}`}>{player.rating}</p>
                  </div>
                  <div>
                    <p className="text-white/30 text-[9px] uppercase tracking-widest font-black mb-1">Очки</p>
                    <p className="text-2xl font-black text-purple-400">{player.points}</p>
                  </div>
                  <div>
                    <p className="text-white/30 text-[9px] uppercase tracking-widest font-black mb-1">Победы</p>
                    <p className="text-2xl font-black text-white">{player.wonTournaments.length}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Остальные игроки ── */}
        {rest.length > 0 && (
          <div className="bg-[#252545]/40 border border-white/5 rounded-[2rem] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="py-4 px-6 text-left text-[9px] font-black uppercase tracking-[0.25em] text-white/30">#</th>
                  <th className="py-4 px-6 text-left text-[9px] font-black uppercase tracking-[0.25em] text-white/30">Игрок</th>
                  <th className="py-4 px-6 text-right text-[9px] font-black uppercase tracking-[0.25em] text-white/30">MMR</th>
                  <th className="py-4 px-6 text-right text-[9px] font-black uppercase tracking-[0.25em] text-white/30">Очки</th>
                  <th className="py-4 px-6 text-right text-[9px] font-black uppercase tracking-[0.25em] text-white/30 hidden md:table-cell">Турниры</th>
                  <th className="py-4 px-6 text-right text-[9px] font-black uppercase tracking-[0.25em] text-white/30 hidden md:table-cell">Победы</th>
                </tr>
              </thead>
              <tbody>
                {rest.map((player, i) => {
                  const rank = i + 4;
                  const isMe = player.id === session?.user?.id;
                  return (
                    <tr
                      key={player.id}
                      className={`border-t border-white/5 transition-colors ${
                        isMe ? "bg-purple-500/10" : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <td className="py-4 px-6 text-white/20 font-black text-xs">{rank}</td>
                      <td className="py-4 px-6 font-bold">
                        {player.name ?? "—"} {player.lastName ?? ""}
                        {isMe && (
                          <span className="ml-2 text-[9px] text-purple-400 font-black uppercase tracking-widest">
                            ВЫ
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right font-black text-white/80">{player.rating}</td>
                      <td className="py-4 px-6 text-right font-black text-purple-400">{player.points}</td>
                      <td className="py-4 px-6 text-right text-white/30 hidden md:table-cell">
                        {player.participations.length}
                      </td>
                      <td className="py-4 px-6 text-right text-white/30 hidden md:table-cell">
                        {player.wonTournaments.length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
