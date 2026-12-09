import { Room } from '@domain/entities/room.entity';
import { createRoom } from '@domain/entities/room.entity';

describe('Room Entity', () => {
  it('should create a valid room', () => {
    const room = createRoom({
      hotelId: 'hotel-1',
      roomTypeId: 'roomtype-1',
      number: '101',
      floor: 1,
    });

    expect(room.number).toBe('101');
    expect(room.floor).toBe(1);
    expect(room.status).toBe('VACANT');
    expect(room.cleanliness).toBe(100);
  });

  it('should reject invalid cleanliness', () => {
    expect(() =>
      createRoom({
        hotelId: 'hotel-1',
        roomTypeId: 'roomtype-1',
        number: '101',
        floor: 1,
        cleanliness: 101,
      }),
    ).toThrow('Cleanliness must be between 0 and 100');
  });

  it('should enforce valid status transitions', () => {
    const room = createRoom({
      hotelId: 'hotel-1',
      roomTypeId: 'roomtype-1',
      number: '101',
      floor: 1,
      status: 'VACANT',
    });

    room.transitionTo('RESERVED');
    expect(room.status).toBe('RESERVED');

    room.transitionTo('OCCUPIED');
    expect(room.status).toBe('OCCUPIED');

    room.transitionTo('DIRTY');
    expect(room.status).toBe('DIRTY');

    room.transitionTo('CLEANING');
    expect(room.status).toBe('CLEANING');

    room.transitionTo('VACANT');
    expect(room.status).toBe('VACANT');
  });

  it('should reject invalid status transition', () => {
    const room = createRoom({
      hotelId: 'hotel-1',
      roomTypeId: 'roomtype-1',
      number: '101',
      floor: 1,
      status: 'VACANT',
    });

    expect(() => room.transitionTo('OCCUPIED')).toThrow(
      'Invalid room status transition: VACANT → OCCUPIED',
    );
  });
});