import { EmployeeTask } from '@domain/entities/employee-task.entity';
import type { Prisma, EmployeeTask as PrismaEmployeeTask } from '@prisma/client';

export class EmployeeTaskMapper {
  toDomain(prisma: PrismaEmployeeTask): EmployeeTask {
    return new EmployeeTask(
      prisma.id,
      prisma.employeeId,
      prisma.type as any,
      prisma.roomId,
      prisma.status as any,
      prisma.dueDate,
      prisma.completedAt,
      prisma.description,
      prisma.createdAt,
    );
  }

  toPrisma(domain: EmployeeTask): Prisma.EmployeeTaskUncheckedCreateInput {
    return {
      id: domain.id,
      employeeId: domain.employeeId,
      type: domain.type,
      roomId: domain.roomId,
      status: domain.status,
      dueDate: domain.dueDate,
      completedAt: domain.completedAt,
      description: domain.description,
      createdAt: domain.createdAt,
    };
  }
}