import { EmployeeTask } from '@domain/entities/employee-task.entity';
import { createEmployeeTask } from '@domain/entities/employee-task.entity';

describe('EmployeeTask Entity', () => {
  it('should create a valid task', () => {
    const task = createEmployeeTask({
      employeeId: 'emp-1',
      type: 'CLEAN_ROOM',
      dueDate: new Date('2026-12-05T16:00:00Z'),
    });

    expect(task.type).toBe('CLEAN_ROOM');
    expect(task.status).toBe('PENDING');
    expect(task.completedAt).toBeNull();
  });

  it('should complete a task', () => {
    const task = createEmployeeTask({
      employeeId: 'emp-1',
      type: 'CLEAN_ROOM',
      dueDate: new Date('2026-12-05T16:00:00Z'),
    });

    task.complete();
    expect(task.status).toBe('COMPLETED');
    expect(task.completedAt).not.toBeNull();
  });

  it('should reject completion before due date', () => {
    expect(() =>
      createEmployeeTask({
        employeeId: 'emp-1',
        type: 'CLEAN_ROOM',
        dueDate: new Date('2026-12-05T16:00:00Z'),
        completedAt: new Date('2026-12-05T15:00:00Z'),
      }),
    ).toThrow('Task cannot be completed before due date');
  });
});