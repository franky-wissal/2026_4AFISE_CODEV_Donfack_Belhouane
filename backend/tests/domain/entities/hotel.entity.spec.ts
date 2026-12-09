import { Test, TestingModule } from '@nestjs/testing';
import { Hotel } from '@domain/entities/hotel.entity';
import { createHotel } from '@domain/entities/hotel.entity';

describe('Hotel Entity', () => {
  it('should create a valid hotel', () => {
    const hotel = createHotel({
      name: 'Grand Hotel',
      address: '123 Main St',
      stars: 4,
      currency: 'EUR',
    });

    expect(hotel.name).toBe('Grand Hotel');
    expect(hotel.stars).toBe(4);
    expect(hotel.reputationScore).toBe(50);
    expect(hotel.budget).toBe(0);
    expect(hotel.currency).toBe('EUR');
  });

  it('should reject invalid stars (less than 1)', () => {
    expect(() =>
      createHotel({
        name: 'Test',
        address: 'Address',
        stars: 0,
      }),
    ).toThrow('Hotel stars must be between 1 and 5');
  });

  it('should reject invalid stars (more than 5)', () => {
    expect(() =>
      createHotel({
        name: 'Test',
        address: 'Address',
        stars: 6,
      }),
    ).toThrow('Hotel stars must be between 1 and 5');
  });

  it('should reject negative budget', () => {
    expect(() =>
      createHotel({
        name: 'Test',
        address: 'Address',
        stars: 3,
        budget: -100,
      }),
    ).toThrow('Hotel budget cannot be negative');
  });

  it('should update reputation within bounds', () => {
    const hotel = createHotel({
      name: 'Test',
      address: 'Address',
      stars: 3,
    });

    hotel.updateReputation(20);
    expect(hotel.reputationScore).toBe(70);

    hotel.updateReputation(50);
    expect(hotel.reputationScore).toBe(100);

    hotel.updateReputation(-200);
    expect(hotel.reputationScore).toBe(0);
  });

  it('should deduct budget correctly', () => {
    const hotel = createHotel({
      name: 'Test',
      address: 'Address',
      stars: 3,
      budget: 10000,
    });

    hotel.deductBudget(3000);
    expect(hotel.budget).toBe(7000);
  });

  it('should reject insufficient budget', () => {
    const hotel = createHotel({
      name: 'Test',
      address: 'Address',
      stars: 3,
      budget: 1000,
    });

    expect(() => hotel.deductBudget(2000)).toThrow('Insufficient budget');
  });
});