"use client";

import { useState, useEffect } from "react";
import { api } from "~/trpc/react";
import Link from "next/link";

export default function ProfilePage() {
  const utils = api.useUtils();
  const { data: user, isLoading } = api.tournament.getMe.useQuery();

  const updateProfile = api.tournament.updateProfile.useMutation({
    onSuccess: () => {
      alert("Профиль обновлен!");
      void utils.tournament.getMe.invalidate();
    },
    onError: (err) => alert(err.message),
  });

  const [form, setForm] = useState({ firstName: "", lastName: "", rating: 1000 });

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.name ?? "",
        lastName: user.lastName ?? "",
        rating: user.rating ?? 1000,
      });
    }
  }, [user]);

  if (isLoading) return <div className="min-h-screen bg-[#1a1a2e] p-12 text-white font-black italic uppercase animate-pulse">Загрузка данных...</div>;
  if (!user) return <div className="min-h-screen bg-[#1a1a2e] p-12 text-white">Пожалуйста, войдите в аккаунт</div>;

  return (
    <main className="min-h-screen bg-[#1a1a2e] p-8 text-white font-sans">
      <div className="max-w-5xl mx-auto">
        <Link href="/" className="text-purple-400 hover:text-purple-300 mb-12 inline-block font-black uppercase italic text-[10px] tracking-[0.2em] transition-colors">
          ← На главную
        </Link>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* КОЛОНКА 1 & 2: Настройки */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#252545]/60 p-10 rounded-[3rem] border border-white/5 backdrop-blur-sm">
              <h1 className="text-5xl font-black italic uppercase mb-10 tracking-tighter">Профиль</h1>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-2 ml-4 tracking-widest">Имя</label>
                    <input 
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      className="w-full bg-[#1a1a2e] border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-purple-500 transition-all font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 mb-2 ml-4 tracking-widest">Фамилия</label>
                    <input 
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                      className="w-full bg-[#1a1a2e] border border-white/10 rounded-2xl px-6 py-4 outline-none focus:border-purple-500 transition-all font-bold"
                    />
                  </div>
                </div>

                <div className="p-8 bg-white/5 rounded-[2rem] border border-white/5">
                  <label className="block text-[10px] font-black uppercase text-purple-400/50 mb-4 ml-2 tracking-widest">Текущий MMR (Рейтинг)</label>
                  <input 
                    type="number"
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                    className="w-full bg-transparent border-none text-5xl font-black italic text-purple-400 outline-none"
                  />
                  <p className="text-[9px] text-slate-600 mt-4 uppercase font-bold tracking-widest">* Влияет на позицию в сетке турниров</p>
                </div>

                <button 
                  onClick={() => updateProfile.mutate(form)}
                  disabled={updateProfile.isPending}
                  className="w-full bg-purple-600 hover:bg-purple-500 py-6 rounded-2xl font-black italic uppercase tracking-widest transition-all shadow-xl shadow-purple-500/20 active:scale-[0.98]"
                >
                  {updateProfile.isPending ? "Сохранение..." : "Обновить данные"}
                </button>
              </div>
            </div>
          </div>

          {/* КОЛОНКА 3: Статистика и инфо */}
          <div className="space-y-6">
            {/* ОЧКИ */}
            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-[2.5rem] shadow-2xl shadow-purple-900/20 relative overflow-hidden group">
              <div className="relative z-10">
                <p className="text-[10px] font-black uppercase opacity-60 mb-1 tracking-widest">Наградные очки</p>
                <div className="flex items-end gap-2">
                  <span className="text-6xl font-black italic tracking-tighter">{user.points ?? 0}</span>
                  <span className="text-xl font-black uppercase mb-2 opacity-80">PTS</span>
                </div>
              </div>
              <div className="absolute -right-4 -bottom-4 text-white/10 text-9xl font-black italic rotate-12 group-hover:rotate-0 transition-transform duration-700">🏆</div>
            </div>

            {/* УВЕДОМЛЕНИЯ */}
            <div className="bg-[#252545]/60 p-8 rounded-[2.5rem] border border-white/5 min-h-[300px]">
              <h2 className="text-[10px] font-black uppercase mb-8 tracking-[0.3em] text-slate-500 italic">События</h2>
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                {user.notifications?.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-[10px] text-slate-700 uppercase font-black tracking-widest">Уведомлений нет</p>
                  </div>
                ) : (
                  user.notifications?.map((n) => (
                    <div key={n.id} className="bg-[#1a1a2e]/50 p-5 rounded-2xl border border-white/5 hover:border-purple-500/30 transition-colors">
                      <p className="text-[11px] leading-relaxed font-bold text-slate-200">{n.text}</p>
                      <div className="flex justify-between items-center mt-3">
                        <span className="text-[8px] text-purple-500/60 uppercase font-black tracking-tighter">Система</span>
                        <span className="text-[8px] text-slate-600 uppercase font-black">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}