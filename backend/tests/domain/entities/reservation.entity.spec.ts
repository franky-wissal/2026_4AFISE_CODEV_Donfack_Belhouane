import { Reservation } from '@domain/entities/reservation.entity';
import { createReservation } from '@domain/entities/reservation.entity';

describe('Reservation Entity', () => {
  const baseProps = {
    hotelId: 'hotel-1',
    roomId: 'room-1',
    guestId: 'guest-1',
    checkInDate: new Date('2026-12-05T15:00:00Z'),
    checkOutDate: new Date('2026-12-07T11:00:00Z'),
    guestCount: 2,
  };

  it('should create a valid reservation', () => {
    const reservation = createReservation(baseProps);

    expect(reservation.status).toBe('PENDING');
    expect(reservation.guestCount).toBe(2);
    expect(reservation.totalAmount).toBe(0);
  });

  it('should reject check-out before check-in', () => {
    expect(() =>
      createReservation({
        ...baseProps,
        checkInDate: new Date('2026-12-07T11:00:00Z'),
        checkOutDate: new Date('2026-12-05T15:00:00Z'),
      }),
    ).toThrow('Check-out date must be after check-in date');
  });

  it('should reject guest count less than 1', () => {
    expect(() =>
      createReservation({
        ...baseProps,
        guestCount: 0,
      }),
    ).toThrow('Guest count must be at least 1');
  });

  it('should enforce valid lifecycle transitions', () => {
    const reservation = createReservation(baseProps);

    reservation.transitionTo('CONFIRMED');
    expect(reservation.status).toBe('CONFIRMED');

    reservation.transitionTo('CHECKED_IN');
    expect(reservation.status).toBe('CHECKED_IN');

    reservation.transitionTo('CHECKED_OUT');
    expect(reservation.status).toBe('CHECKED_OUT');
  });

  it('should reject invalid lifecycle transition', () => {
    const reservation = createReservation(baseProps);

    expect(() => reservation.transitionTo('CHECKED_OUT')).toThrow(
      'Invalid reservation lifecycle transition: PENDING → CHECKED_OUT',
    );
  });
});