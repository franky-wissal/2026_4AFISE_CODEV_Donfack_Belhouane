import { Injectable, NotFoundException } from '@nestjs/common';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';

@Injectable()
export class GetEmployeeUseCase {
  constructor(private readonly employeeRepository: IEmployeeRepository) {}
  async execute(id: string) {
    const employee = await this.employeeRepository.findById(id);
    if (!employee) throw new NotFoundException(`Employee ${id} not found`);
    return employee;
  }
}
