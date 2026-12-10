import { GameSession } from '@domain/entities/game-session.entity';
import type { Prisma, GameSession as PrismaGameSession } from '@prisma/client';

export class GameSessionMapper {
  toDomain(prisma: PrismaGameSession): GameSession {
    return new GameSession(
      prisma.id,
      prisma.hotelId,
      prisma.playerId,
      prisma.startDate,
      prisma.currentDay,
      prisma.score,
      prisma.isActive,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: GameSession): Prisma.GameSessionUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      playerId: domain.playerId,
      startDate: domain.startDate,
      currentDay: domain.currentDay,
      score: domain.score,
      isActive: domain.isActive,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}