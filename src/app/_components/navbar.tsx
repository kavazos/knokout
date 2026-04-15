"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import Link from "next/link";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#1a1a2e]/80 backdrop-blur-md border-b border-white/5 px-8 py-4">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link href="/" className="text-xl font-black italic tracking-tighter uppercase text-white hover:text-purple-400 transition-colors">
          Tournament <span className="text-purple-500">Hub</span>
        </Link>
        <Link href="/leaderboard" className="text-white/60 hover:text-white text-sm font-bold uppercase tracking-widest transition-colors">
          Leaderboard
        </Link>

        <div className="flex items-center gap-6">
          {session ? (
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-[10px] font-black uppercase text-purple-400 leading-none">
                  {session.user.email === "admin123@gmail.com" ? "Администратор" : "Игрок"}
                </p>
                <p className="text-xs font-bold text-white">{session.user.name || "Пользователь"}</p>
              </div>
              
              <button
                onClick={() => signOut()}
                className="bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/20 px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-red-400 transition-all"
              >
                Выйти
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn()}
              className="bg-purple-600 hover:bg-purple-500 px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-purple-500/20 transition-all hover:scale-105 active:scale-95"
            >
              Войти
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}   