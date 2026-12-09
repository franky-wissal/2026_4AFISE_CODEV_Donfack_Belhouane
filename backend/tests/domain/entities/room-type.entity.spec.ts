import { RoomType } from '@domain/entities/room-type.entity';
import { createRoomType } from '@domain/entities/room-type.entity';

describe('RoomType Entity', () => {
  it('should create a valid room type', () => {
    const roomType = createRoomType({
      hotelId: 'hotel-1',
      name: 'Double',
      basePrice: 20000,
      capacity: 2,
      amenities: ['Wi-Fi', 'TV'],
    });

    expect(roomType.name).toBe('Double');
    expect(roomType.basePrice).toBe(20000);
    expect(roomType.capacity).toBe(2);
    expect(roomType.amenities).toEqual(['Wi-Fi', 'TV']);
  });

  it('should reject capacity less than 1', () => {
    expect(() =>
      createRoomType({
        hotelId: 'hotel-1',
        name: 'Single',
        basePrice: 10000,
        capacity: 0,
      }),
    ).toThrow('Capacity must be >= 1');
  });

  it('should reject non-positive base price', () => {
    expect(() =>
      createRoomType({
        hotelId: 'hotel-1',
        name: 'Single',
        basePrice: 0,
        capacity: 1,
      }),
    ).toThrow('Base price must be > 0');
  });
});