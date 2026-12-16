import { Injectable } from '@nestjs/common';
import { IReservationRepository } from '@domain/repositories/i-reservation.repository';
import { Reservation } from '@domain/entities/reservation.entity';
import { PrismaService } from '../prisma/prisma.service';
import { ReservationMapper } from '../../mappers/reservation.mapper';

@Injectable()
export class ReservationRepositoryImpl implements IReservationRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: ReservationMapper) {}

  async findById(id: string): Promise<Reservation | null> {
    const prisma = await this.prisma.reservation.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findAll(): Promise<Reservation[]> {
    const reservations = await this.prisma.reservation.findMany();
    return reservations.map((r) => this.mapper.toDomain(r));
  }

  async findByHotelId(hotelId: string): Promise<Reservation[]> {
    const reservations = await this.prisma.reservation.findMany({ where: { hotelId } });
    return reservations.map(r => this.mapper.toDomain(r));
  }

  async findByRoomId(roomId: string): Promise<Reservation[]> {
    const reservations = await this.prisma.reservation.findMany({ where: { roomId } });
    return reservations.map(r => this.mapper.toDomain(r));
  }

  async findByGuestId(guestId: string): Promise<Reservation[]> {
    const reservations = await this.prisma.reservation.findMany({ where: { guestId } });
    return reservations.map(r => this.mapper.toDomain(r));
  }

  async findByStatus(status: string): Promise<Reservation[]> {
    const reservations = await this.prisma.reservation.findMany({ where: { status } });
    return reservations.map(r => this.mapper.toDomain(r));
  }

  async create(reservation: Reservation): Promise<Reservation> {
    const created = await this.prisma.reservation.create({ data: this.mapper.toPrisma(reservation) });
    return this.mapper.toDomain(created);
  }

  async update(reservation: Reservation): Promise<Reservation> {
    const updated = await this.prisma.reservation.update({
      where: { id: reservation.id },
      data: this.mapper.toPrisma(reservation),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.reservation.delete({ where: { id } });
  }
}