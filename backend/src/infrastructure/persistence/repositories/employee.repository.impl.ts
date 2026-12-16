import { Injectable } from '@nestjs/common';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';
import { Employee } from '@domain/entities/employee.entity';
import { PrismaService } from '../prisma/prisma.service';
import { EmployeeMapper } from '../../mappers/employee.mapper';

@Injectable()
export class EmployeeRepositoryImpl implements IEmployeeRepository {
  constructor(private readonly prisma: PrismaService, private readonly mapper: EmployeeMapper) {}

  async findById(id: string): Promise<Employee | null> {
    const prisma = await this.prisma.employee.findUnique({ where: { id } });
    return prisma ? this.mapper.toDomain(prisma) : null;
  }

  async findAll(): Promise<Employee[]> {
    const employees = await this.prisma.employee.findMany();
    return employees.map((e) => this.mapper.toDomain(e));
  }

  async findByHotelId(hotelId: string): Promise<Employee[]> {
    const employees = await this.prisma.employee.findMany({ where: { hotelId } });
    return employees.map(e => this.mapper.toDomain(e));
  }

  async findByRole(role: string): Promise<Employee[]> {
    const employees = await this.prisma.employee.findMany({ where: { role } });
    return employees.map(e => this.mapper.toDomain(e));
  }

  async findActiveByHotelId(hotelId: string): Promise<Employee[]> {
    const employees = await this.prisma.employee.findMany({ where: { hotelId, isActive: true } });
    return employees.map(e => this.mapper.toDomain(e));
  }

  async create(employee: Employee): Promise<Employee> {
    const created = await this.prisma.employee.create({ data: this.mapper.toPrisma(employee) });
    return this.mapper.toDomain(created);
  }

  async update(employee: Employee): Promise<Employee> {
    const updated = await this.prisma.employee.update({
      where: { id: employee.id },
      data: this.mapper.toPrisma(employee),
    });
    return this.mapper.toDomain(updated);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.employee.delete({ where: { id } });
  }
}