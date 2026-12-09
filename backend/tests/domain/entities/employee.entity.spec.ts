import { Employee } from '@domain/entities/employee.entity';
import { createEmployee } from '@domain/entities/employee.entity';

describe('Employee Entity', () => {
  it('should create a valid employee', () => {
    const employee = createEmployee({
      hotelId: 'hotel-1',
      role: 'RECEPTIONIST',
      name: 'Jane Smith',
      hireDate: new Date('2025-01-15'),
      salary: 200000,
      skill: 75,
    });

    expect(employee.name).toBe('Jane Smith');
    expect(employee.role).toBe('RECEPTIONIST');
    expect(employee.skill).toBe(75);
    expect(employee.fatigue).toBe(0);
    expect(employee.isActive).toBe(true);
  });

  it('should reject invalid skill', () => {
    expect(() =>
      createEmployee({
        hotelId: 'hotel-1',
        role: 'RECEPTIONIST',
        name: 'Test',
        hireDate: new Date(),
        salary: 200000,
        skill: 150,
      }),
    ).toThrow('Skill must be between 0 and 100');
  });

  it('should reject non-positive salary', () => {
    expect(() =>
      createEmployee({
        hotelId: 'hotel-1',
        role: 'RECEPTIONIST',
        name: 'Test',
        hireDate: new Date(),
        salary: 0,
      }),
    ).toThrow('Salary must be positive');
  });

  it('should check if employee can be assigned task', () => {
    const employee = createEmployee({
      hotelId: 'hotel-1',
      role: 'HOUSEKEEPER',
      name: 'Test',
      hireDate: new Date(),
      salary: 200000,
      skill: 75,
      fatigue: 50,
    });

    expect(employee.canBeAssignedTask()).toBe(true);

    employee.increaseFatigue(45);
    expect(employee.fatigue).toBe(95);
    expect(employee.canBeAssignedTask()).toBe(false);
  });

  it('should increase and reduce fatigue', () => {
    const employee = createEmployee({
      hotelId: 'hotel-1',
      role: 'HOUSEKEEPER',
      name: 'Test',
      hireDate: new Date(),
      salary: 200000,
      skill: 75,
    });

    employee.increaseFatigue(30);
    expect(employee.fatigue).toBe(30);

    employee.reduceFatigue(10);
    expect(employee.fatigue).toBe(20);
  });
});