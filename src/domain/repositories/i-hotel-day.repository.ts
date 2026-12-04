import type { HotelDay } from '../entities/hotel-day.entity';
import type { EntityId } from '@shared/enums';

export interface IHotelDayRepository {
  findById(id: EntityId): Promise<HotelDay | null>;
  findByHotelAndDate(hotelId: EntityId, date: Date): Promise<HotelDay | null>;
  findByHotelId(hotelId: EntityId): Promise<HotelDay[]>;
  create(day: HotelDay): Promise<HotelDay>;
  update(day: HotelDay): Promise<HotelDay>;
}