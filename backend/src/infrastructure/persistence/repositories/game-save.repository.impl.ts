import { Injectable } from '@nestjs/common';
import { Prisma, type GameSession, type GameState } from '@prisma/client';
import type { GameClientData } from '@shared/dtos';
import { migrateSimState } from '@shared/sim/state';
import type { HotelProjection } from '@domain/entities/hotel-projection';
import {
  IGameSaveRepository,
  type GameSave,
  type HotelResource,
} from '@domain/repositories/i-game-save.repository';
import { gameDate } from '@domain/entities/hotel-projection';
import { PrismaService } from '../prisma/prisma.service';

type Tx = Prisma.TransactionClient;

@Injectable()
export class GameSaveRepositoryImpl implements IGameSaveRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveByPlayer(playerId: string): Promise<GameSave | null> {
    const session = await this.prisma.gameSession.findFirst({
      where: { playerId, isActive: true, hotel: { gameState: { snapshot: { not: null } } } },
      orderBy: { startDate: 'desc' },
    });
    return session ? this.load(session) : null;
  }

  async findBySession(sessionId: string): Promise<GameSave | null> {
    const session = await this.prisma.gameSession.findUnique({ where: { id: sessionId } });
    return session?.isActive ? this.load(session) : null;
  }

  async findByHotel(hotelId: string): Promise<GameSave | null> {
    const session = await this.prisma.gameSession.findFirst({
      where: { hotelId },
      orderBy: { startDate: 'desc' },
    });
    return session ? this.load(session) : null;
  }

  async create(save: GameSave, projection: HotelProjection): Promise<GameSave> {
    await this.prisma.$transaction(async (tx) => {
      await tx.gameSession.updateMany({
        where: { playerId: save.playerId, isActive: true },
        data: { isActive: false },
      });
      await tx.hotel.create({
        data: {
          id: save.hotelId,
          name: 'Hotel Empire',
          address: '1 place de la Gare',
          currency: 'EUR',
          ...projection.hotel,
        },
      });
      await tx.gameSession.create({
        data: {
          id: save.sessionId,
          hotelId: save.hotelId,
          playerId: save.playerId,
          startDate: save.startDate,
          currentDay: save.state.day,
          score: save.state.score,
        },
      });
      await tx.gameState.create({ data: { hotelId: save.hotelId, ...stateColumns(save) } });
      await writeRows(tx, projection);
    });
    return save;
  }

  async commit(
    save: GameSave,
    expectedRevision: number,
    projection: HotelProjection,
  ): Promise<GameSave | null> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.gameState.updateMany({
        where: { hotelId: save.hotelId, revision: expectedRevision },
        data: stateColumns(save),
      });
      if (count === 0) return null;
      await tx.gameSession.update({
        where: { id: save.sessionId },
        data: { currentDay: save.state.day, score: save.state.score },
      });
      await tx.hotel.update({ where: { id: save.hotelId }, data: projection.hotel });
      await writeRows(tx, projection);
      return save;
    });
  }

  async isManaged(resource: HotelResource, id: string): Promise<boolean> {
    const hotelId = await this.hotelOf(resource, id);
    if (!hotelId) return false;
    const state = await this.prisma.gameState.findFirst({
      where: { hotelId, snapshot: { not: null } },
      select: { id: true },
    });
    return state !== null;
  }

  private async hotelOf(resource: HotelResource, id: string): Promise<string | undefined> {
    const query = { where: { id }, select: { hotelId: true } };
    switch (resource) {
      case 'hotel':
        return id;
      case 'room':
        return (await this.prisma.room.findUnique(query))?.hotelId;
      case 'reservation':
        return (await this.prisma.reservation.findUnique(query))?.hotelId;
      case 'employee':
        return (await this.prisma.employee.findUnique(query))?.hotelId;
      case 'complaint':
        return (await this.prisma.complaint.findUnique(query))?.hotelId;
      case 'session':
        return (await this.prisma.gameSession.findUnique(query))?.hotelId;
      case 'task':
        return (
          await this.prisma.employeeTask.findUnique({ where: { id }, include: { employee: true } })
        )?.employee.hotelId;
    }
  }

  private async load(session: GameSession): Promise<GameSave | null> {
    const row = await this.prisma.gameState.findUnique({ where: { hotelId: session.hotelId } });
    return row ? toSave(session, row) : null;
  }
}

function toSave(session: GameSession, row: GameState): GameSave | null {
  if (row.snapshot === null) return null;
  const state = migrateSimState(JSON.parse(row.snapshot));
  if (!state) return null;
  return {
    sessionId: session.id,
    hotelId: session.hotelId,
    playerId: session.playerId,
    startDate: session.startDate,
    revision: row.revision,
    checksum: row.checksum ?? '',
    lastBatchId: row.lastBatchId,
    state,
    client: row.client as GameClientData | null,
    savedAt: row.lastTickAt,
  };
}

function stateColumns(save: GameSave) {
  const speed = save.client?.speed;
  return {
    currentDay: save.state.day,
    currentTime: gameDate(save.startDate, save.state.day, save.state.minute),
    isPaused: save.state.phase !== 'running',
    speedMultiplier: typeof speed === 'number' && speed > 0 ? speed : 1,
    lastTickAt: save.savedAt,
    revision: save.revision,
    snapshot: JSON.stringify(save.state),
    checksum: save.checksum,
    lastBatchId: save.lastBatchId,
    client: (save.client ?? Prisma.DbNull) as Prisma.InputJsonValue | typeof Prisma.DbNull,
  };
}

/** Inserts new rows and updates the changed ones, parents before children. */
async function writeRows(tx: Tx, p: HotelProjection): Promise<void> {
  const upsert = <T extends { id: string }>(
    rows: T[],
    write: (args: { where: { id: string }; create: T; update: T }) => Promise<unknown>,
  ) =>
    rows.reduce<Promise<unknown>>(
      (done, row) => done.then(() => write({ where: { id: row.id }, create: row, update: row })),
      Promise.resolve(),
    );
  await upsert(p.roomTypes, (a) => tx.roomType.upsert(a));
  await upsert(p.rooms, (a) => tx.room.upsert(a));
  await upsert(p.guests, (a) => tx.guest.upsert(a));
  await upsert(p.reservations, (a) => tx.reservation.upsert(a));
  await upsert(p.employees, (a) => tx.employee.upsert(a));
  await upsert(p.tasks, (a) => tx.employeeTask.upsert(a));
  await upsert(p.services, (a) => tx.service.upsert(a));
  await upsert(p.complaints, (a) => tx.complaint.upsert(a));
  await upsert(p.transactions, (a) => tx.financialTransaction.upsert(a));
  await upsert(p.constructions, (a) => tx.construction.upsert(a));
  await upsert(p.days, (a) => tx.hotelDay.upsert(a));
}
