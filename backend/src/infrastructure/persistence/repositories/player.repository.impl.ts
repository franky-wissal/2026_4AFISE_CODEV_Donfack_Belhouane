import { Injectable } from '@nestjs/common';
import { Player } from '@domain/entities/player.entity';
import { IPlayerRepository } from '@domain/repositories/i-player.repository';
import { PrismaService } from '../prisma/prisma.service';

type Row = { id: string; username: string; passwordHash: string; createdAt: Date };
const toDomain = (row: Row) => new Player(row.id, row.username, row.passwordHash, row.createdAt);

@Injectable()
export class PlayerRepositoryImpl implements IPlayerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Player | null> {
    const row = await this.prisma.player.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findByUsername(username: string): Promise<Player | null> {
    const row = await this.prisma.player.findUnique({ where: { username } });
    return row ? toDomain(row) : null;
  }

  async create(player: Player): Promise<Player> {
    return toDomain(await this.prisma.player.create({ data: { ...player } }));
  }
}
