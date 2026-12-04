import type { Employee } from '../entities/employee.entity';
import type { EntityId } from '@shared/enums';
import type { EmployeeRole } from '@shared/enums';

export interface IEmployeeRepository {
  findById(id: EntityId): Promise<Employee | null>;
  findByHotelId(hotelId: EntityId): Promise<Employee[]>;
  findByRole(role: EmployeeRole): Promise<Employee[]>;
  findActiveByHotelId(hotelId: EntityId): Promise<Employee[]>;
  create(employee: Employee): Promise<Employee>;
  update(employee: Employee): Promise<Employee>;
  delete(id: EntityId): Promise<void>;
}