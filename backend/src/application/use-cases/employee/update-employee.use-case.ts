import { Injectable, NotFoundException } from '@nestjs/common';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';

export interface UpdateEmployeeRequest {
  id: string;
  role?: any;
  name?: string;
  salary?: number;
  skill?: number;
  isActive?: boolean;
}

@Injectable()
export class UpdateEmployeeUseCase {
  constructor(private readonly employeeRepository: IEmployeeRepository) {}

  async execute(request: UpdateEmployeeRequest) {
    const employee = await this.employeeRepository.findById(request.id);
    if (!employee) throw new NotFoundException(`Employee ${request.id} not found`);

    if (request.role !== undefined) employee.role = request.role;
    if (request.name !== undefined) employee.name = request.name;
    if (request.salary !== undefined) employee.salary = request.salary;
    if (request.skill !== undefined) employee.skill = request.skill;
    if (request.isActive !== undefined) employee.isActive = request.isActive;
    employee.updatedAt = new Date();

    return this.employeeRepository.update(employee);
  }
}
