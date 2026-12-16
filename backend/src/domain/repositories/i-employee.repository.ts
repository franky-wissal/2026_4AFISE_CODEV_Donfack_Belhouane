import type { Employee } from '../entities/employee.entity';
import type { EntityId } from '@shared/enums';
import type { EmployeeRole } from '@shared/enums';

export abstract class IEmployeeRepository {
  abstract findById(id: EntityId): Promise<Employee | null>;
  abstract findAll(): Promise<Employee[]>;
  abstract findByHotelId(hotelId: EntityId): Promise<Employee[]>;
  abstract findByRole(role: EmployeeRole): Promise<Employee[]>;
  abstract findActiveByHotelId(hotelId: EntityId): Promise<Employee[]>;
  abstract create(employee: Employee): Promise<Employee>;
  abstract update(employee: Employee): Promise<Employee>;
  abstract delete(id: EntityId): Promise<void>;
}