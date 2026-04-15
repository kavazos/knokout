import { z } from "zod";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
  adminProcedure,
} from "~/server/api/trpc";
import { TRPCError } from "@trpc/server";

// Вспомогательная функция для генерации пар
function generatePairs(participants: any[], gridType: string) {
  let list = [...participants];

  if (gridType === "Reseeding") {
    list.sort((a, b) => (b.frozenRating ?? 0) - (a.frozenRating ?? 0));
    const pairs = [];
    while (list.length > 1) {
      pairs.push([list.shift(), list.pop()]);
    }
    if (list.length === 1) pairs.push([list.shift(), null]);
    return pairs;
  } 
  
  if (gridType === "Draw") {
    list.sort(() => Math.random() - 0.5);
  }

  const pairs = [];
  for (let i = 0; i < list.length; i += 2) {
    pairs.push([list[i], list[i + 1] || null]);
  }
  return pairs;
}

export const tournamentRouter = createTRPCRouter({
  // Получение всех турниров для главной страницы
  getAll: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.tournament.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        winner: true,
        participants: { include: { user: true } }
      }
    });
  }),

  // Получение данных конкретного турнира
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const tournament = await ctx.db.tournament.findUnique({
        where: { id: input.id },
        include: {
          winner: true,
          participants: { include: { user: true } },
          rounds: {
            orderBy: { number: "asc" },
            include: {
              matches: {
                include: {
                  player1: { include: { user: true } },
                  player2: { include: { user: true } },
                }
              }
            }
          }
        },
      });

      if (!tournament) throw new TRPCError({ code: "NOT_FOUND", message: "Турнир не найден" });
      return tournament;
    }),

  // Создание турнира (Админ)
  create: adminProcedure
    .input(z.object({
      name: z.string().min(1),
      participantsLimit: z.number().min(2),
      gridType: z.string().default("Fixed"),
      gamesPerMatch: z.number().default(1),
      tieBreakType: z.string().default("Armageddon"),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.tournament.create({
        data: {
          name: input.name,
          participantsLimit: input.participantsLimit,
          gridType: input.gridType,
          gamesPerMatch: input.gamesPerMatch,
          tieBreakType: input.tieBreakType,
          status: "REGISTRATION",
          userId: ctx.session.user.id,
        },
      });
    }),

  // Удаление турнира (Админ) — исправляет ошибку на главной странице
  delete: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.tournament.delete({
        where: { id: input.id },
      });
    }),

  // Регистрация пользователя в турнире
  join: protectedProcedure
    .input(z.object({ tournamentId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const tournament = await ctx.db.tournament.findUnique({
        where: { id: input.tournamentId },
        include: { participants: true },
      });

      if (!tournament) throw new TRPCError({ code: "NOT_FOUND" });
      if (tournament.status !== "REGISTRATION") throw new TRPCError({ code: "BAD_REQUEST", message: "Регистрация закрыта" });

      const alreadyJoined = tournament.participants.some(p => p.userId === userId);
      if (alreadyJoined) throw new TRPCError({ code: "BAD_REQUEST", message: "Вы уже участвуете" });

      if (tournament.participants.length >= tournament.participantsLimit) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Мест нет" });
      }

      const user = await ctx.db.user.findUnique({ where: { id: userId } });
      const newParticipant = await ctx.db.participant.create({
        data: {
          tournamentId: input.tournamentId,
          userId: userId,
          frozenRating: user?.rating ?? 1000,
        }
      });

      await ctx.db.notification.create({
        data: {
          userId: userId,
          text: `🎮 Вы зарегистрировались на турнир "${tournament.name}". Удачи в боях!`
        }
      });

      const updatedParticipants = await ctx.db.participant.findMany({
        where: { tournamentId: input.tournamentId },
      });

      if (updatedParticipants.length === tournament.participantsLimit) {
        await ctx.db.tournament.update({
          where: { id: input.tournamentId },
          data: { status: "IN_PROGRESS" },
        });

        const round = await ctx.db.round.create({
          data: { number: 1, tournamentId: input.tournamentId },
        });

        const pairs = generatePairs(updatedParticipants, tournament.gridType);
        
        for (const [p1, p2] of pairs) {
          await ctx.db.match.create({
            data: {
              roundId: round.id,
              player1Id: p1.id,
              player2Id: p2?.id || null,
            },
          });
        }
      }

      return newParticipant;
    }),

  // Обновление результата матча и логика завершения турнира
  updateMatchResult: adminProcedure
    .input(z.object({
      matchId: z.string(),
      score1: z.number().min(0),
      score2: z.number().min(0),
      isFinished: z.boolean(),
      winnerId: z.string().nullable(),
    }))
    .mutation(async ({ ctx, input }) => {
      const matchBefore = await ctx.db.match.findUnique({
        where: { id: input.matchId },
        include: { round: { include: { tournament: { include: { participants: true } } } } }
      });

      if (!matchBefore) throw new TRPCError({ code: "NOT_FOUND" });
      const tournament = matchBefore.round.tournament;
      let finalWinnerId = input.winnerId;

      if (input.isFinished && input.score1 === input.score2) {
        if (tournament.tieBreakType === "Armageddon") {
          finalWinnerId = matchBefore.player2Id;
        } else if (tournament.tieBreakType === "Points") {
          const p1 = tournament.participants.find(p => p.id === matchBefore.player1Id);
          const p2 = tournament.participants.find(p => p.id === matchBefore.player2Id);
          finalWinnerId = (p1?.frozenRating ?? 0) >= (p2?.frozenRating ?? 0) 
            ? matchBefore.player1Id 
            : matchBefore.player2Id;
        }
      }

      const updatedMatch = await ctx.db.match.update({
        where: { id: input.matchId },
        data: {
          score1: input.score1,
          score2: input.score2,
          isFinished: input.isFinished,
          winnerId: finalWinnerId,
        },
        include: {
          round: {
            include: {
              tournament: {
                include: {
                  rounds: { include: { matches: true } },
                  participants: { include: { user: true } }
                }
              },
              matches: true 
            }
          }
        }
      });

      const currentRound = updatedMatch.round;
      const allMatchesInRoundFinished = currentRound.matches.every(m => m.isFinished);

      if (allMatchesInRoundFinished) {
        const winnersIds = currentRound.matches.map(m => m.winnerId).filter(id => id !== null);
        const winners = tournament.participants.filter(p => winnersIds.includes(p.id));

        if (winners.length > 1) {
          const nextRound = await ctx.db.round.create({
            data: { number: currentRound.number + 1, tournamentId: tournament.id },
          });

          const pairs = generatePairs(winners, tournament.gridType);
          for (const [p1, p2] of pairs) {
            await ctx.db.match.create({
              data: {
                roundId: nextRound.id,
                player1Id: p1.id,
                player2Id: p2?.id || null,
              },
            });
          }
        } else if (winners.length === 1) {
          const tournamentWinner = winners[0]!;
          
          await ctx.db.tournament.update({
            where: { id: tournament.id },
            data: { 
              status: "FINISHED",
              winnerId: tournamentWinner.userId 
            }
          });

          // ИЗМЕНЕНИЕ: Теперь обновляются и наградные очки, и текущий MMR (rating)
          await ctx.db.user.update({
            where: { id: tournamentWinner.userId },
            data: { 
              points: { increment: 100 },
              rating: { increment: 100 } 
            }
          });

          await ctx.db.notification.create({
            data: {
              userId: tournamentWinner.userId,
              text: `🏆 ПОБЕДА! Вы выиграли турнир "${tournament.name}". Вам начислено 100 очков и 100 к MMR!`
            }
          });
        }
      }

      return updatedMatch;
    }),

  // Получение данных текущего пользователя (профиль)
  getMe: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.user.findUnique({ 
      where: { id: ctx.session.user.id },
      include: {
        notifications: {
          orderBy: { createdAt: "desc" },
          take: 15
        }
      }
    });
  }),

  // Обновление профиля
  updateProfile: protectedProcedure
    .input(z.object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      rating: z.number().min(0).max(5000),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.user.update({
        where: { id: ctx.session.user.id },
        data: {
          name: input.firstName,
          lastName: input.lastName,
          rating: input.rating,
        },
      });
    }),
  
  // Лидерборд всех игроков
getLeaderboard: publicProcedure.query(async ({ ctx }) => {
  return ctx.db.user.findMany({
    orderBy: [{ rating: "desc" }, { points: "desc" }],
    select: {
      id: true,
      name: true,
      lastName: true,
      rating: true,
      points: true,
      wonTournaments: { select: { id: true } },
      participations: { select: { tournamentId: true } },
    },
  });
}),

// Снятие участника с турнира (только во время регистрации)
kickParticipant: adminProcedure
  .input(z.object({
    participantId: z.string(),
    tournamentId: z.string(),
  }))
  .mutation(async ({ ctx, input }) => {
    const tournament = await ctx.db.tournament.findUnique({
      where: { id: input.tournamentId },
    });

    if (!tournament) throw new TRPCError({ code: "NOT_FOUND", message: "Турнир не найден" });
    if (tournament.status !== "REGISTRATION") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Турнир уже начался, снять нельзя" });
    }

    const participant = await ctx.db.participant.findUnique({
      where: { id: input.participantId },
    });

    if (!participant) throw new TRPCError({ code: "NOT_FOUND", message: "Участник не найден" });

    await ctx.db.participant.delete({ where: { id: input.participantId } });

    await ctx.db.notification.create({
      data: {
        userId: participant.userId,
        text: `❌ Вы были сняты с турнира "${tournament.name}" администратором.`,
      },
    });

    return { success: true };
  }),
});