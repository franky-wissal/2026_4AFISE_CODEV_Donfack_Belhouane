import { Injectable } from '@nestjs/common';
import { IEmployeeTaskRepository } from '@domain/repositories/i-employee-task.repository';
import { EmployeeTask } from '@domain/entities/employee-task.entity';
import { PrismaService } from '../prisma/prisma.service';
import { EmployeeTaskMapper } from '../../mappers/employee-task.mapper';

@Injectable()
export class EmployeeTaskRepositoryImpl implements IEmployeeTaskRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: EmployeeTaskMapper) {}

  async findById(id: string): Promise<EmployeeTask | null> {
    const prisma = await this.prisma.employeeTask.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findByEmployeeId(employeeId: string): Promise<EmployeeTask[]> {
    const tasks = await this.prisma.employeeTask.findMany({ where: { employeeId } });
    return tasks.map(t => this.mapper.toDomain(t));
  }

  async findByStatus(status: string): Promise<EmployeeTask[]> {
    const tasks = await this.prisma.employeeTask.findMany({ where: { status } });
    return tasks.map(t => this.mapper.toDomain(t));
  }

  async findInProgressByEmployeeId(employeeId: string): Promise<EmployeeTask | null> {
    const task = await this.prisma.employeeTask.findFirst({ where: { employeeId, status: 'IN_PROGRESS' } });
    return task ? this.mapper.toDomain(task) : null;
  }

  async create(task: EmployeeTask): Promise<EmployeeTask> {
    const created = await this.prisma.employeeTask.create({ data: this.mapper.toPrisma(task) });
    return this.mapper.toDomain(created);
  }

  async update(task: EmployeeTask): Promise<EmployeeTask> {
    const updated = await this.prisma.employeeTask.update({
      where: { id: task.id },
      data: this.mapper.toPrisma(task),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.employeeTask.delete({ where: { id } });
  }
}