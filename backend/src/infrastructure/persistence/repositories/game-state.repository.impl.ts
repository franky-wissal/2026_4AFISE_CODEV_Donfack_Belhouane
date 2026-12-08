import { Injectable } from '@nestjs/common';
import { IGameStateRepository } from '@domain/repositories/i-game-state.repository';
import { GameState } from '@domain/entities/game-state.entity';
import { PrismaService } from '../prisma/prisma.service';
import { GameStateMapper } from '../../mappers/game-state.mapper';

@Injectable()
export class GameStateRepositoryImpl implements IGameStateRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: GameStateMapper) {}

  async findById(id: string): Promise<GameState | null> {
    const prisma = await this.prisma.gameState.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findByHotelId(hotelId: string): Promise<GameState | null> {
    const state = await this.prisma.gameState.findUnique({ where: { hotelId } });
    return state ? this.mapper.toDomain(state) : null;
  }

  async create(state: GameState): Promise<GameState> {
    const created = await this.prisma.gameState.create({ data: this.mapper.toPrisma(state) });
    return this.mapper.toDomain(created);
  }

  async update(state: GameState): Promise<GameState> {
    const updated = await this.prisma.gameState.update({
      where: { id: state.id },
      data: this.mapper.toPrisma(state),
    });
    return this.mapper.toDomain(updated);
  }
}