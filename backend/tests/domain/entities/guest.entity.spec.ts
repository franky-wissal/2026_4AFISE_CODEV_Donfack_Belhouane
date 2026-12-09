import { Guest } from '@domain/entities/guest.entity';
import { createGuest } from '@domain/entities/guest.entity';

describe('Guest Entity', () => {
  it('should create a valid guest', () => {
    const guest = createGuest({
      name: 'John Doe',
      email: 'john@example.com',
    });

    expect(guest.name).toBe('John Doe');
    expect(guest.email).toBe('john@example.com');
    expect(guest.loyaltyLevel).toBe('BRONZE');
    expect(guest.vip).toBe(false);
    expect(guest.satisfactionScore).toBe(50);
  });

  it('should reject invalid satisfaction score', () => {
    expect(() =>
      createGuest({
        name: 'Test',
        email: 'test@test.com',
        satisfactionScore: 101,
      }),
    ).toThrow('Satisfaction score must be between 0 and 100');
  });
});