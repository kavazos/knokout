"use client";

import Link from "next/link";
import { api } from "~/trpc/react";
import { useSession } from "next-auth/react";

export default function HomePage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.email === "admin123@gmail.com";

  const utils = api.useUtils();
  const { data: tournaments, isLoading } = api.tournament.getAll.useQuery();

  // Исправлено: добавлена типизация для err
  const deleteTournament = api.tournament.delete.useMutation({
    onSuccess: () => {
      void utils.tournament.getAll.invalidate();
    },
    onError: (err: { message: string }) => alert("Ошибка при удалении: " + err.message),
  });

  const getGridLabel = (type: string) => {
    switch (type) {
      case "Fixed": return "Жесткая сетка";
      case "Reseeding": return "Перепосев";
      case "Draw": return "Жеребьевка";
      default: return type;
    }
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#1a1a2e] flex items-center justify-center text-white font-sans uppercase tracking-widest italic font-black">
      Загрузка арен...
    </div>
  );

  return (
    <main className="min-h-screen bg-[#1a1a2e] p-12 text-white font-sans">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-16">
          <div>
            <h1 className="text-5xl font-black uppercase italic tracking-tighter text-white">Tournaments</h1>
            <Link href="/profile" className="text-purple-400 text-[10px] font-black uppercase tracking-widest hover:underline mt-2 inline-block">
              Мой профиль →
            </Link>
          </div>
          
          {isAdmin && (
            <Link 
              href="/tournament/create" 
              className="bg-purple-600 hover:bg-purple-500 px-8 py-4 rounded-2xl font-black text-xs transition-all uppercase tracking-widest shadow-lg shadow-purple-500/20"
            >
              Создать турнир +
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {tournaments?.map((t) => (
            <div key={t.id} className="group relative bg-[#252545]/40 border border-white/5 p-8 rounded-[2.5rem] hover:border-purple-500/30 transition-all duration-500">
              
              {isAdmin && (
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    if(confirm(`Удалить турнир "${t.name}"?`)) deleteTournament.mutate({ id: t.id });
                  }}
                  className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white transition-all z-20"
                >✕</button>
              )}

              <Link href={`/tournament/${t.id}`} className="block">
                <div className="mb-6 flex gap-2">
                  <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                    t.status === "REGISTRATION" ? "bg-orange-500/10 text-orange-400 border-orange-500/20" : 
                    t.status === "FINISHED" ? "bg-slate-500/10 text-slate-400 border-slate-500/20" :
                    "bg-green-500/10 text-green-400 border-green-500/20"
                  }`}>
                    {t.status === "REGISTRATION" ? "Регистрация" : t.status === "FINISHED" ? "Завершен" : "В процессе"}
                  </span>
                  
                  {/* Защита от отсутствия поля difficulty */}
                  {t.difficulty && (
                    <span className="bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-[8px] font-black text-slate-500 uppercase tracking-tighter">
                      {t.difficulty}
                    </span>
                  )}
                </div>

                <h3 className="text-2xl font-black mb-1 tracking-tight group-hover:text-purple-400 transition-colors uppercase italic">
                  {t.name}
                </h3>

                {t.status === "FINISHED" && t.winner && (
                  <div className="mb-6 text-yellow-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 animate-pulse">
                    <span>🏆</span> {t.winner.lastName}
                  </div>
                )}
                
                <div className={`space-y-4 ${t.status !== "FINISHED" ? "mt-6" : "mt-0"}`}>
                  <div className="flex flex-wrap gap-2">
                    <div className="bg-white/5 px-3 py-1.5 rounded-xl text-[10px] font-bold text-slate-400 uppercase">
                      👥 Мест: {t.participantsLimit}
                    </div>
                    <div className="bg-white/5 px-3 py-1.5 rounded-xl text-[10px] font-bold text-slate-400 uppercase">
                      ⚙️ {getGridLabel(t.gridType)}
                    </div>
                    <div className="bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-xl text-[10px] font-black text-purple-400 uppercase italic tracking-tighter">
                      ⚡️ {t.tieBreakType}
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
                  <span className="text-slate-600 text-[10px] font-bold">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                  <span className="text-purple-500 text-xs font-black uppercase tracking-widest group-hover:translate-x-1 transition-transform">
                    Войти →
                  </span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}