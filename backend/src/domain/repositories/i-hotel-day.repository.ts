import type { HotelDay } from '../entities/hotel-day.entity';
import type { EntityId } from '@shared/enums';

export abstract class IHotelDayRepository {
  abstract findById(id: EntityId): Promise<HotelDay | null>;
  abstract findByHotelAndDate(hotelId: EntityId, date: Date): Promise<HotelDay | null>;
  abstract findByHotelId(hotelId: EntityId): Promise<HotelDay[]>;
  abstract create(day: HotelDay): Promise<HotelDay>;
  abstract update(day: HotelDay): Promise<HotelDay>;
}