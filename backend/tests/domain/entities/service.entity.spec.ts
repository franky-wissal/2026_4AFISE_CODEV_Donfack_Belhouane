import { Service } from '@domain/entities/service.entity';
import { createService } from '@domain/entities/service.entity';

describe('Service Entity', () => {
  it('should create a valid service', () => {
    const service = createService({
      hotelId: 'hotel-1',
      name: 'Breakfast',
      category: 'RESTAURANT',
      price: 1500,
    });

    expect(service.name).toBe('Breakfast');
    expect(service.category).toBe('RESTAURANT');
    expect(service.price).toBe(1500);
    expect(service.isActive).toBe(true);
  });

  it('should reject negative price', () => {
    expect(() =>
      createService({
        hotelId: 'hotel-1',
        name: 'Test',
        category: 'SPA',
        price: -100,
      }),
    ).toThrow('Service price must be non-negative');
  });
});