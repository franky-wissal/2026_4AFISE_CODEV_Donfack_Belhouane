import { GameState } from '@domain/entities/game-state.entity';
import type { Prisma, GameState as PrismaGameState } from '@prisma/client';

export class GameStateMapper {
  toDomain(prisma: PrismaGameState): GameState {
    return new GameState(
      prisma.id,
      prisma.hotelId,
      prisma.currentDay,
      prisma.currentTime,
      prisma.isPaused,
      prisma.speedMultiplier,
      prisma.lastTickAt,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: GameState): Prisma.GameStateUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      currentDay: domain.currentDay,
      currentTime: domain.currentTime,
      isPaused: domain.isPaused,
      speedMultiplier: domain.speedMultiplier,
      lastTickAt: domain.lastTickAt,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}