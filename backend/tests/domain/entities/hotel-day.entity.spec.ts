import { HotelDay } from '@domain/entities/hotel-day.entity';
import { createHotelDay } from '@domain/entities/hotel-day.entity';

describe('HotelDay Entity', () => {
  it('should create a valid hotel day', () => {
    const day = createHotelDay({
      hotelId: 'hotel-1',
      date: new Date('2026-12-05'),
      revenue: 50000,
      expense: 20000,
      occupancyRate: 75,
      guestCount: 30,
    });

    expect(day.revenue).toBe(50000);
    expect(day.expense).toBe(20000);
    expect(day.occupancyRate).toBe(75);
    expect(day.guestCount).toBe(30);
  });

  it('should reject invalid occupancy rate', () => {
    expect(() =>
      createHotelDay({
        hotelId: 'hotel-1',
        date: new Date(),
        occupancyRate: 101,
      }),
    ).toThrow('Occupancy rate must be between 0 and 100');
  });

  it('should reject negative revenue', () => {
    expect(() =>
      createHotelDay({
        hotelId: 'hotel-1',
        date: new Date(),
        revenue: -100,
      }),
    ).toThrow('Revenue and expense must be non-negative');
  });
});