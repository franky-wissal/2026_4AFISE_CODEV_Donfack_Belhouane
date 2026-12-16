import { Injectable, NotFoundException } from '@nestjs/common';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';

export interface UpdateTaskRequest {
  id: string;
  status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  completedAt?: string;
}

@Injectable()
export class UpdateTaskUseCase {
  constructor(private readonly taskRepository: IEmployeeTaskRepository) {}

  async execute(request: UpdateTaskRequest) {
    const task = await this.taskRepository.findById(request.id);
    if (!task) throw new NotFoundException(`Task ${request.id} not found`);

    if (request.status === 'COMPLETED') {
      task.complete();
      if (request.completedAt) task.completedAt = new Date(request.completedAt);
    } else if (request.status === 'IN_PROGRESS') {
      task.start();
    } else if (request.status === 'CANCELLED') {
      task.cancel();
    } else if (request.status === 'PENDING') {
      task.status = 'PENDING';
    }

    return this.taskRepository.update(task);
  }
}
