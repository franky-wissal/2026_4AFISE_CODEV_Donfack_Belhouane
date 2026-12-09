import { AssignTaskUseCase } from '@application/use-cases/employee/assign-task.use-case';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';

describe('AssignTaskUseCase', () => {
  it('should assign a task to an available employee', async () => {
    const mockEmployeeRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'emp-1',
        canBeAssignedTask: jest.fn().mockReturnValue(true),
      }),
    } as unknown as IEmployeeRepository;

    const mockTaskRepository = {
      findInProgressByEmployeeId: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'task-1' }),
    } as unknown as IEmployeeTaskRepository;

    const useCase = new AssignTaskUseCase(
      mockEmployeeRepository,
      mockTaskRepository,
    );

    const result = await useCase.execute({
      employeeId: 'emp-1',
      type: 'CLEAN_ROOM',
      dueDate: new Date('2026-12-05T16:00:00Z'),
    });

    expect(result).toBeDefined();
    expect(mockTaskRepository.create).toHaveBeenCalledTimes(1);
  });

  it('should reject task assignment for fatigued employee', async () => {
    const mockEmployeeRepository = {
      findById: jest.fn().mockResolvedValue({
        id: 'emp-1',
        canBeAssignedTask: jest.fn().mockReturnValue(false),
      }),
    } as unknown as IEmployeeRepository;

    const mockTaskRepository = {} as unknown as IEmployeeTaskRepository;

    const useCase = new AssignTaskUseCase(
      mockEmployeeRepository,
      mockTaskRepository,
    );

    await expect(
      useCase.execute({
        employeeId: 'emp-1',
        type: 'CLEAN_ROOM',
        dueDate: new Date(),
      }),
    ).rejects.toThrow('Employee is fatigued or inactive');
  });
});