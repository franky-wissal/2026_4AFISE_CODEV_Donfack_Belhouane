import { Injectable } from '@nestjs/common';
import { IEmployeeRepository } from '@domain/repositories/i-employee.repository';

@Injectable()
export class ListEmployeesUseCase {
  constructor(private readonly employeeRepository: IEmployeeRepository) {}
  async execute(query: { hotelId?: string }) {
    if (query.hotelId) return this.employeeRepository.findByHotelId(query.hotelId);
    return this.employeeRepository.findAll();
  }
}
