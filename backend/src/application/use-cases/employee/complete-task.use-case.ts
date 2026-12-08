import { Injectable, NotFoundException } from '@nestjs/common';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';

export interface CompleteTaskRequest {
  id: string;
  completedAt?: Date;
}

@Injectable()
export class CompleteTaskUseCase {
  constructor(private readonly taskRepository: IEmployeeTaskRepository) {}

  async execute(request: CompleteTaskRequest) {
    const task = await this.taskRepository.findById(request.id);
    if (!task) {
      throw new NotFoundException(`Task ${request.id} not found`);
    }

    task.complete();
    if (request.completedAt) {
      task.completedAt = request.completedAt;
    }

    return this.taskRepository.update(task);
  }
}