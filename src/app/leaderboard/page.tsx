"use client";

import { api } from "~/trpc/react";
import { useSession } from "next-auth/react";

export default function LeaderboardPage() {
  const { data: players, isLoading } = api.tournament.getLeaderboard.useQuery();
  const { data: session } = useSession();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#1a1a2e] flex items-center justify-center">
        <p className="text-white/50 text-lg tracking-widest animate-pulse">ЗАГРУЗКА...</p>
      </main>
    );
  }

  const top3 = players?.slice(0, 3) ?? [];
  const rest = players?.slice(3) ?? [];

  const medalColors: Record<number, string> = {
    0: "text-yellow-400",
    1: "text-gray-300",
    2: "text-amber-600",
  };

  const medalBg: Record<number, string> = {
    0: "bg-yellow-400/10 border border-yellow-400/30",
    1: "bg-gray-300/10 border border-gray-300/20",
    2: "bg-amber-600/10 border border-amber-600/20",
  };

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <main className="min-h-screen bg-[#1a1a2e] text-white p-8 md:p-12 font-sans">
      <div className="max-w-5xl mx-auto">
        <div className="bg-[#252540] rounded-[2.5rem] p-8 md:p-12">

          <h1 className="text-5xl font-black uppercase mb-2 tracking-tight">
            Лидерборд
          </h1>
          <p className="text-purple-400 text-sm font-semibold tracking-widest mb-12 uppercase">
            Рейтинг всех игроков
          </p>

          {/* Топ-3 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
            {top3.map((player, i) => (
              <div
                key={player.id}
                className={`rounded-2xl p-6 flex flex-col gap-3 ${medalBg[i]} ${
                  player.id === session?.user?.id
                    ? "ring-2 ring-purple-500 ring-offset-2 ring-offset-[#252540]"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{medals[i]}</span>
                  <span className={`text-sm font-bold uppercase tracking-widest ${medalColors[i]}`}>
                    #{i + 1}
                  </span>
                </div>
                <div>
                  <p className="text-xl font-black uppercase">
                    {player.name ?? "—"} {player.lastName ?? ""}
                  </p>
                  {player.id === session?.user?.id && (
                    <span className="text-xs text-purple-400 font-semibold">ВЫ</span>
                  )}
                </div>
                <div className="flex gap-4 mt-1">
                  <div>
                    <p className="text-white/40 text-xs uppercase tracking-widest">MMR</p>
                    <p className={`text-2xl font-black ${medalColors[i]}`}>{player.rating}</p>
                  </div>
                  <div>
                    <p className="text-white/40 text-xs uppercase tracking-widest">Очки</p>
                    <p className="text-2xl font-black text-purple-400">{player.points}</p>
                  </div>
                  <div>
                    <p className="text-white/40 text-xs uppercase tracking-widest">Победы</p>
                    <p className="text-2xl font-black text-white">{player.wonTournaments.length}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Остальные игроки */}
          <div className="rounded-2xl overflow-hidden border border-white/5">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white/5 text-white/40 uppercase text-xs tracking-widest">
                  <th className="py-3 px-5 text-left">#</th>
                  <th className="py-3 px-5 text-left">Игрок</th>
                  <th className="py-3 px-5 text-right">MMR</th>
                  <th className="py-3 px-5 text-right">Очки</th>
                  <th className="py-3 px-5 text-right">Турниров</th>
                  <th className="py-3 px-5 text-right">Побед</th>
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
                        isMe ? "bg-purple-500/10" : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <td className="py-3 px-5 text-white/30 font-bold">{rank}</td>
                      <td className="py-3 px-5 font-semibold">
                        {player.name ?? "—"} {player.lastName ?? ""}
                        {isMe && (
                          <span className="ml-2 text-xs text-purple-400 font-bold">ВЫ</span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right font-bold text-white/80">
                        {player.rating}
                      </td>
                      <td className="py-3 px-5 text-right text-purple-400 font-bold">
                        {player.points}
                      </td>
                      <td className="py-3 px-5 text-right text-white/50">
                        {player.participations.length}
                      </td>
                      <td className="py-3 px-5 text-right text-white/50">
                        {player.wonTournaments.length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </main>
  );
}
