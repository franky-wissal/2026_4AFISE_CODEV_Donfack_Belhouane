import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { io, type Socket } from 'socket.io-client';
import type { AddressInfo } from 'node:net';
import type { GameSaveDto } from '@shared/dtos';
import { createAutoplayer } from '@shared/sim/autoplayer';
import {
  MAX_COMMANDS_PER_BATCH,
  recordCommands,
  stateChecksum,
  type GameCommand,
} from '@shared/sim/commands';
import { createLocalEngine } from '@shared/sim/engine';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { PrismaService } from '../../src/infrastructure/persistence/prisma/prisma.service';

/**
 * The real application on a real PostgreSQL (DATABASE_URL, migrations applied),
 * as in CI. Skipped on a machine without a database.
 */
const withDatabase = process.env.DATABASE_URL ? describe : describe.skip;

withDatabase('game on the server (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const players: string[] = [];
  const hotels: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication({ logger: false });
    configureApp(app);
    await app.listen(0);
    prisma = app.get(PrismaService);
  }, 60_000);

  afterAll(async () => {
    // Only the rows of this run.
    const guests = await prisma.reservation.findMany({ where: { hotelId: { in: hotels } } });
    await prisma.hotel.deleteMany({ where: { id: { in: hotels } } });
    await prisma.guest.deleteMany({ where: { id: { in: guests.map((r) => r.guestId) } } });
    await prisma.player.deleteMany({ where: { id: { in: players } } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function register() {
    const username = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    const { body } = await http()
      .post('/api/auth/register')
      .send({ username, password: 'motdepasse' })
      .expect(201);
    players.push(body.player.id);
    return { username, token: body.token as string };
  }

  async function newGame(token: string): Promise<GameSaveDto> {
    const { body } = await http().post('/api/game-saves').set(bearer(token)).expect(201);
    hotels.push(body.hotelId);
    return body;
  }

  /** A browser: local engine, queue of commands, batches. */
  function browser(token: string, save: GameSaveDto) {
    const queue: GameCommand[] = [];
    let revision = save.revision;
    const engine = recordCommands(createLocalEngine(save.state), (c) => queue.push(c));
    const send = async (extra: object = {}) => {
      while (queue.length > 0) {
        const commands = queue.splice(0, MAX_COMMANDS_PER_BATCH);
        const { body } = await http()
          .post(`/api/game-saves/${save.sessionId}/commands`)
          .set(bearer(token))
          .send({
            batchId: crypto.randomUUID(),
            revision,
            commands,
            ...(queue.length === 0 ? { checksum: stateChecksum(engine.getState()) } : {}),
            ...extra,
          })
          .expect(200);
        revision = body.revision;
      }
    };
    return { engine, send, revision: () => revision };
  }

  it('creates accounts, logs in, and protects what must be', async () => {
    const { username, token } = await register();
    await http().post('/api/auth/register').send({ username, password: 'motdepasse' }).expect(409);
    await http()
      .post('/api/auth/register')
      .send({ username: 'a b', password: 'motdepasse' })
      .expect(400);
    await http()
      .post('/api/auth/register')
      .send({ username: 'abcd', password: 'court' })
      .expect(400);
    const wrong = await http().post('/api/auth/login').send({ username, password: 'mauvais-mdp' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.code).toBe('UNAUTHORIZED');
    const { body } = await http()
      .post('/api/auth/login')
      .send({ username: username.toUpperCase(), password: 'motdepasse' })
      .expect(200);
    await http().get('/api/auth/me').set(bearer(body.token)).expect(200, body.player);
    await http().get('/api/auth/me').expect(401);
    await http()
      .get('/api/auth/me')
      .set(bearer(`${token}x`))
      .expect(401);
    await http().post('/api/rooms').send({}).expect(401);
    await http().get('/api/game-saves/current').set(bearer(token)).expect(404);
    const stored = await prisma.player.findUniqueOrThrow({ where: { username } });
    expect(stored.passwordHash).not.toContain('motdepasse');
  });

  it('plays 6 days and stores rooms, guests, staff, finances and works', async () => {
    const { token } = await register();
    const save = await newGame(token);
    const { engine, send } = browser(token, save);
    const bot = createAutoplayer(engine, { hire: true, build: true });
    const client = { player: { x: 10, y: 20 }, speed: 2 };
    for (let day = 0; day < 6; day++) {
      bot.playDay();
      await send({ client });
    }
    const state = engine.getState();
    const { body: current } = await http()
      .get('/api/game-saves/current')
      .set(bearer(token))
      .expect(200);
    expect(current.state).toEqual(JSON.parse(JSON.stringify(state)));
    expect(current.client).toEqual(client);

    const list = async (path: string) =>
      (await http().get(`/api/${path}?hotelId=${save.hotelId}`).expect(200)).body;
    const rooms = await list('rooms');
    expect(rooms).toHaveLength(state.roomOrder.length);
    for (const room of rooms) expect(room.status).toBe(state.rooms[room.number].status);

    const transactions: { type: string; amount: number }[] = await list('finance/transactions');
    const sum = (type: string) =>
      transactions.filter((t) => t.type === type).reduce((n, t) => n + t.amount, 0);
    // The accounts explain the till to the cent.
    expect(save.state.money + sum('INCOME') - sum('EXPENSE')).toBe(state.money);

    expect((await list('constructions')).length).toBe(state.built.length + state.projects.length);
    const reservations = await list('reservations');
    expect(reservations.some((r: { status: string }) => r.status === 'CHECKED_OUT')).toBe(true);
    const employees = await list('employees');
    expect(employees.filter((e: { isActive: boolean }) => e.isActive)).toHaveLength(
      Object.keys(state.staff).length,
    );
    expect(await list('scoring')).toMatchObject({ score: state.score, profitability: state.money });
    expect(await prisma.hotelDay.count({ where: { hotelId: save.hotelId } })).toBe(7);
    const session = await prisma.gameSession.findUniqueOrThrow({ where: { id: save.sessionId } });
    expect(session).toMatchObject({ currentDay: 7, score: state.score, isActive: true });
  }, 120_000);

  it('refuses cheating, replays, conflicts and strangers', async () => {
    const { token } = await register();
    const save = await newGame(token);
    const post = (body: object, by = token) =>
      http().post(`/api/game-saves/${save.sessionId}/commands`).set(bearer(by)).send(body);
    const batch = {
      batchId: crypto.randomUUID(),
      revision: 0,
      commands: [{ name: 'advance', args: [5] }],
    };

    await post({ ...batch, checksum: 'faux' }).expect(409);
    await post({ ...batch, commands: [{ name: 'load', args: [{}] }] }).expect(400);
    await post({ ...batch, commands: Array(501).fill(batch.commands[0]) }).expect(400);
    await post({ ...batch, money: 1 }).expect(400);
    await post(batch, (await register()).token).expect(403);

    const first = await post(batch).expect(200);
    const again = await post(batch).expect(200); // same batch: applied once
    expect(again.body).toEqual(first.body);
    await post({ ...batch, batchId: crypto.randomUUID() }).expect(409); // old revision

    // Two devices at the same time: exactly one wins.
    const race = await Promise.all(
      [1, 2].map(() => post({ ...batch, batchId: crypto.randomUUID(), revision: 1 })),
    );
    expect(race.map((r) => r.status).sort()).toEqual([200, 409]);

    // The hotel of a game cannot be changed behind its back.
    const { body: rooms } = await http().get(`/api/rooms?hotelId=${save.hotelId}`);
    const cheat = await http()
      .patch(`/api/rooms/${rooms[0].id}`)
      .set(bearer(token))
      .send({ status: 'VACANT' });
    expect(cheat.status).toBe(403);
    expect(cheat.body.error.code).toBe('FORBIDDEN');
    await http()
      .patch(`/api/ROOMS/${rooms[0].id}`)
      .set(bearer(token))
      .send({ status: 'VACANT' })
      .expect(403);
    await http()
      .post('/api/finance/transactions')
      .set(bearer(token))
      .send({
        hotelId: save.hotelId,
        type: 'INCOME',
        amount: 1,
        description: 'x',
        date: new Date(),
      })
      .expect(403);

    // A new game replaces the active one; the old hotel is kept.
    const next = await newGame(token);
    const { body: current } = await http().get('/api/game-saves/current').set(bearer(token));
    expect(current.sessionId).toBe(next.sessionId);
    await http().get(`/api/hotels/${save.hotelId}`).expect(200);
    await post({ ...batch, batchId: crypto.randomUUID(), revision: 2 }).expect(404);
  }, 60_000);

  it('warns the other devices of the player, and only them', async () => {
    const { token } = await register();
    const stranger = await register();
    const save = await newGame(token);
    const { port } = app.getHttpServer().address() as AddressInfo;
    const received: Record<string, unknown[]> = {
      origin: [],
      other: [],
      stranger: [],
      anonymous: [],
    };
    const sockets: Socket[] = [];
    const connect = (name: string, auth: object) =>
      new Promise<void>((resolve) => {
        const socket = io(`http://localhost:${port}`, {
          transports: ['websocket'],
          reconnection: false,
          auth,
        });
        sockets.push(socket);
        socket.on('game:state', (update) => received[name].push(update));
        socket.on(name === 'anonymous' ? 'disconnect' : 'connect', () => resolve());
      });
    await connect('origin', { token, clientId: 'c1' });
    await connect('other', { token, clientId: 'c2' });
    await connect('stranger', { token: stranger.token, clientId: 'c3' });
    await connect('anonymous', {}); // closed by the server
    await new Promise((resolve) => setTimeout(resolve, 100));

    await http()
      .post(`/api/game-saves/${save.sessionId}/commands`)
      .set({ ...bearer(token), 'X-Client-Id': 'c1' })
      .send({
        batchId: crypto.randomUUID(),
        revision: 0,
        commands: [{ name: 'advance', args: [1] }],
      })
      .expect(200);
    await new Promise((resolve) => setTimeout(resolve, 200));
    sockets.forEach((s) => s.disconnect());
    expect(received).toEqual({
      origin: [],
      other: [{ sessionId: save.sessionId, revision: 1, day: 1, minute: 421 }],
      stranger: [],
      anonymous: [],
    });
  }, 30_000);

  it('runs a stay through the REST endpoints of a hotel without a game', async () => {
    const auth = bearer((await register()).token);
    const hotel = await prisma.hotel.create({
      data: {
        name: 'Test',
        address: '-',
        stars: 3,
        reputationScore: 50,
        budget: 100_000,
        currency: 'EUR',
      },
    });
    hotels.push(hotel.id);
    const type = await prisma.roomType.create({
      data: { hotelId: hotel.id, name: 'Standard', basePrice: 8000, capacity: 2, amenities: [] },
    });
    const post = (path: string, body: object) => http().post(`/api/${path}`).set(auth).send(body);
    const roomBody = { hotelId: hotel.id, roomTypeId: type.id, number: '101', floor: 1 };
    const room = (await post('rooms', roomBody).expect(201)).body;
    await post('rooms', roomBody).expect(409);
    const guest = await prisma.guest.create({
      data: { name: 'Client Test', email: `${crypto.randomUUID()}@example.invalid` },
    });
    const booking = {
      hotelId: hotel.id,
      roomId: room.id,
      guestId: guest.id,
      checkInDate: '2027-01-10T15:00:00.000Z',
      checkOutDate: '2027-01-12T11:00:00.000Z',
      guestCount: 2,
    };
    const created = await post('reservations', booking);
    expect(created.body).toMatchObject({ status: 'PENDING' });
    const reservation = created.body;
    await post('reservations', booking).expect(409);
    await post('check-in', { reservationId: reservation.id }).expect(409); // not confirmed
    await http()
      .patch(`/api/reservations/${reservation.id}`)
      .set(auth)
      .send({ status: 'CONFIRMED' })
      .expect(200);
    expect((await post('check-in', { reservationId: reservation.id })).status).toBeLessThan(300);
    expect((await http().get(`/api/rooms/${room.id}`)).body.status).toBe('OCCUPIED');
    expect((await post('check-out', { reservationId: reservation.id })).status).toBeLessThan(300);
    expect((await http().get(`/api/rooms/${room.id}`)).body.status).toBe('DIRTY');
    await http().get(`/api/rooms/pas-un-uuid`).expect(400);
    await http().get(`/api/rooms/${crypto.randomUUID()}`).expect(404);
  }, 30_000);
});
