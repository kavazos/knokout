import "~/styles/globals.css";

import { type Metadata } from "next";
import { Geist } from "next/font/google";
import { Providers } from "src/app/_components/provider"; 
import { Navbar } from "src/app/_components/navbar"; // Импортируем навбар

export const metadata: Metadata = {
  title: "Tournament Platform",
  description: "Elite Gaming Tournaments",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={`${geist.variable}`}>
      <body className="antialiased bg-[#1a1a2e]">
        {/* Providers должен быть самым верхним уровнем, чтобы хуки в Navbar работали */}
        <Providers>
          <Navbar />
          
          {/* Добавляем основной контейнер с отступом (pt-24), 
              чтобы контент не перекрывался фиксированным навбаром */}
          <main className="pt-24 min-h-screen">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}