import { Employee } from '@domain/entities/employee.entity';
import type { Prisma, Employee as PrismaEmployee } from '@prisma/client';

export class EmployeeMapper {
  toDomain(prisma: PrismaEmployee): Employee {
    return new Employee(
      prisma.id,
      prisma.hotelId,
      prisma.role as any,
      prisma.name,
      prisma.hireDate,
      prisma.salary,
      prisma.skill,
      prisma.fatigue,
      prisma.performance,
      prisma.isActive,
      prisma.createdAt,
      prisma.updatedAt,
    );
  }

  toPrisma(domain: Employee): Prisma.EmployeeUncheckedCreateInput {
    return {
      id: domain.id,
      hotelId: domain.hotelId,
      role: domain.role,
      name: domain.name,
      hireDate: domain.hireDate,
      salary: domain.salary,
      skill: domain.skill,
      fatigue: domain.fatigue,
      performance: domain.performance,
      isActive: domain.isActive,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }
}