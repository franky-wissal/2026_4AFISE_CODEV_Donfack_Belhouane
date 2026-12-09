import { Complaint } from '@domain/entities/complaint.entity';
import { createComplaint } from '@domain/entities/complaint.entity';

describe('Complaint Entity', () => {
  it('should create a valid complaint', () => {
    const complaint = createComplaint({
      hotelId: 'hotel-1',
      guestId: 'guest-1',
      category: 'ROOM_CLEANLINESS',
      severity: 'MEDIUM',
      description: 'Room was not cleaned',
    });

    expect(complaint.status).toBe('OPEN');
    expect(complaint.severity).toBe('MEDIUM');
    expect(complaint.resolvedAt).toBeNull();
  });

  it('should resolve a complaint', () => {
    const complaint = createComplaint({
      hotelId: 'hotel-1',
      guestId: 'guest-1',
      category: 'NOISE',
      severity: 'HIGH',
      description: 'Too noisy',
    });

    complaint.resolve('Issue fixed');
    expect(complaint.status).toBe('RESOLVED');
    expect(complaint.resolution).toBe('Issue fixed');
    expect(complaint.resolvedAt).not.toBeNull();
  });

  it('should reject resolved status without resolvedAt', () => {
    expect(() =>
      createComplaint({
        hotelId: 'hotel-1',
        guestId: 'guest-1',
        category: 'NOISE',
        severity: 'HIGH',
        description: 'Test',
        status: 'RESOLVED',
      }),
    ).toThrow('ResolvedAt must be set when status is RESOLVED');
  });
});