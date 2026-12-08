import { Injectable } from '@nestjs/common';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';
import { createEmployee } from '@domain/entities/employee.entity';

export interface CreateEmployeeRequest {
  hotelId: string;
  role: string;
  name: string;
  hireDate: Date;
  salary: number;
  skill: number;
}

@Injectable()
export class CreateEmployeeUseCase {
  constructor(private readonly employeeRepository: IEmployeeRepository) {}

  async execute(request: CreateEmployeeRequest) {
    const employee = createEmployee({
      hotelId: request.hotelId,
      role: request.role as any,
      name: request.name,
      hireDate: request.hireDate,
      salary: request.salary,
      skill: request.skill,
    });
    return this.employeeRepository.create(employee);
  }
}