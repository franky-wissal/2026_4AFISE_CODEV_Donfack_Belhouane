import { Injectable, NotFoundException } from '@nestjs/common';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';

@Injectable()
export class ListEmployeeTasksUseCase {
  constructor(private readonly taskRepository: IEmployeeTaskRepository) {}
  async execute(employeeId: string) {
    return this.taskRepository.findByEmployeeId(employeeId);
  }
}
