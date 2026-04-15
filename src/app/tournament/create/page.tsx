"use client";

import { useState, useEffect } from "react";
import { api } from "~/trpc/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function CreateTournament() {
  const router = useRouter();
  const { data: session, status } = useSession();
  
  const [name, setName] = useState("");
  const [participantsLimit, setParticipantsLimit] = useState(4);
  const [gridType, setGridType] = useState("Fixed"); // По умолчанию жесткая сетка
  const [tieBreakType, setTieBreakType] = useState("Armageddon");

  // Защита страницы: если не админ, отправляем домой
  useEffect(() => {
    if (status === "unauthenticated" || (status === "authenticated" && session?.user?.email !== "admin123@gmail.com")) {
      router.push("/");
    }
  }, [session, status, router]);

  const createTournament = api.tournament.create.useMutation({
    onSuccess: (t) => {
      router.push(`/tournament/${t.id}`);
    },
    onError: (err) => alert("Ошибка создания: " + err.message),
  });

  const handleSubmit = () => {
    if (!name.trim()) return alert("Введите название турнира");
    createTournament.mutate({
      name,
      gridType,
      gamesPerMatch: 1,
      tieBreakType,
      participantsLimit,
    });
  };

  if (status === "loading") return <div className="min-h-screen bg-[#1a1a2e] p-12 text-white italic uppercase font-black">Проверка доступа...</div>;

  return (
    <main className="min-h-screen bg-[#1a1a2e] p-8 md:p-12 text-white font-sans">
      <div className="max-w-2xl mx-auto bg-[#252545] border border-white/5 p-10 rounded-[3rem] shadow-2xl">
        <div className="flex justify-between items-center mb-10">
           <h1 className="text-4xl font-black uppercase italic tracking-tighter">Новый турнир</h1>
           <Link href="/" className="text-[10px] font-bold text-slate-500 hover:text-white uppercase tracking-widest transition-colors">
             ← Отмена
           </Link>
        </div>
        
        <div className="space-y-8">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-purple-400 mb-3 ml-2">Название анонса</label>
            <input 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#1a1a2e] border border-white/5 rounded-2xl px-6 py-4 outline-none focus:border-purple-500 transition-all text-lg font-bold"
              placeholder="Напр: Friday Night Fight"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-purple-400 mb-3 ml-2">Макс. участников</label>
              <select 
                value={participantsLimit} 
                onChange={(e) => setParticipantsLimit(Number(e.target.value))}
                className="w-full bg-[#1a1a2e] border border-white/5 rounded-2xl px-4 py-4 outline-none text-white font-bold cursor-pointer"
              >
                {[2, 4, 8, 16, 32].map(num => <option key={num} value={num} className="bg-[#1a1a2e]">{num} игроков</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-purple-400 mb-3 ml-2">Тип жеребьевки</label>
              <select 
                value={gridType} 
                onChange={(e) => setGridType(e.target.value)} 
                className="w-full bg-[#1a1a2e] border border-white/5 rounded-2xl px-4 py-4 outline-none font-bold cursor-pointer"
              >
                <option value="Fixed" className="bg-[#1a1a2e]">Жесткая (Fixed)</option>
                <option value="Reseeding" className="bg-[#1a1a2e]">Перепосев (Reseeding)</option>
                <option value="Draw" className="bg-[#1a1a2e]">Случайная (Draw)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-purple-400 mb-3 ml-2">Тайбрейк</label>
            <select 
              value={tieBreakType} 
              onChange={(e) => setTieBreakType(e.target.value)} 
              className="w-full bg-[#1a1a2e] border border-white/5 rounded-2xl px-4 py-4 outline-none font-bold cursor-pointer"
            >
              <option value="Armageddon" className="bg-[#1a1a2e]">Армагеддон</option>
              <option value="Blitz" className="bg-[#1a1a2e]">Блиц</option>
              <option value="Points" className="bg-[#1a1a2e]">По очкам</option>
            </select>
          </div>

          <button 
            onClick={handleSubmit}
            disabled={createTournament.isPending || !name}
            className="w-full bg-purple-600 hover:bg-purple-500 py-6 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-purple-500/20 transition-all active:scale-95 disabled:opacity-50"
          >
            {createTournament.isPending ? "Создание..." : "Опубликовать анонс"}
          </button>
        </div>
      </div>
    </main>
  );
}