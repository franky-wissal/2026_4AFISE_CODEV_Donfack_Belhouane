import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';
import { createEmployeeTask } from '@domain/entities/employee-task.entity';

export interface AssignTaskRequest {
  employeeId: string;
  type: string;
  roomId?: string | null;
  dueDate: Date;
  description?: string | null;
}

@Injectable()
export class AssignTaskUseCase {
  constructor(
    private readonly employeeRepository: IEmployeeRepository,
    private readonly taskRepository: IEmployeeTaskRepository,
  ) {}

  async execute(request: AssignTaskRequest) {
    const employee = await this.employeeRepository.findById(request.employeeId);
    if (!employee) {
      throw new NotFoundException(`Employee ${request.employeeId} not found`);
    }

    if (!employee.canBeAssignedTask()) {
      throw new ConflictException('Employee is fatigued or inactive');
    }

    const existingInProgress = await this.taskRepository.findInProgressByEmployeeId(request.employeeId);
    if (existingInProgress) {
      throw new ConflictException('Employee already has an in-progress task');
    }

    const task = createEmployeeTask({
      employeeId: request.employeeId,
      type: request.type as any,
      roomId: request.roomId ?? null,
      dueDate: request.dueDate,
      description: request.description ?? null,
    });

    return this.taskRepository.create(task);
  }
}