"use client";

import { api } from "~/trpc/react";
import { useSession } from "next-auth/react";

interface Props {
  participantId: string;
  tournamentId: string;
  userName: string;
  tournamentStatus: string;
}

export function KickParticipantButton({
  participantId,
  tournamentId,
  userName,
  tournamentStatus,
}: Props) {
  const { data: session } = useSession();
  const utils = api.useUtils();

  const kick = api.tournament.kickParticipant.useMutation({
    onSuccess: () => {
      void utils.tournament.getById.invalidate({ id: tournamentId });
    },
  });

  // Показываем кнопку только администратору и только во время регистрации
  const isAdmin = (session?.user as { role?: string })?.role === "ADMIN";
  if (!isAdmin || tournamentStatus !== "REGISTRATION") return null;

  return (
    <button
      onClick={() => {
        if (confirm(`Снять ${userName} с турнира?`)) {
          kick.mutate({ participantId, tournamentId });
        }
      }}
      disabled={kick.isPending}
      className="ml-auto text-xs font-bold uppercase tracking-widest text-red-400 
                 hover:text-red-300 hover:bg-red-400/10 px-3 py-1 rounded-lg 
                 transition-all disabled:opacity-50"
    >
      {kick.isPending ? "..." : "✕ Снять"}
    </button>
  );
}