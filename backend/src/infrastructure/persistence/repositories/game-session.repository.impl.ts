import { Injectable } from '@nestjs/common';
import { IGameSessionRepository } from '@domain/repositories/i-game-session.repository';
import { GameSession } from '@domain/entities/game-session.entity';
import { PrismaService } from '../prisma/prisma.service';
import { GameSessionMapper } from '../../mappers/game-session.mapper';

@Injectable()
export class GameSessionRepositoryImpl implements IGameSessionRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: GameSessionMapper) {}

  async findById(id: string): Promise<GameSession | null> {
    const prisma = await this.prisma.gameSession.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findActiveByHotelId(hotelId: string): Promise<GameSession | null> {
    const session = await this.prisma.gameSession.findFirst({ where: { hotelId, isActive: true } });
    return session ? this.mapper.toDomain(session) : null;
  }

  async findByHotelId(hotelId: string): Promise<GameSession[]> {
    const sessions = await this.prisma.gameSession.findMany({ where: { hotelId } });
    return sessions.map(s => this.mapper.toDomain(s));
  }

  async create(session: GameSession): Promise<GameSession> {
    const created = await this.prisma.gameSession.create({ data: this.mapper.toPrisma(session) });
    return this.mapper.toDomain(created);
  }

  async update(session: GameSession): Promise<GameSession> {
    const updated = await this.prisma.gameSession.update({
      where: { id: session.id },
      data: this.mapper.toPrisma(session),
    });
    return this.mapper.toDomain(updated);
  }
}