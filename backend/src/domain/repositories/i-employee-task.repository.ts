import type { EmployeeTask } from '../entities/employee-task.entity';
import type { EntityId } from '@shared/enums';
import type { TaskStatus } from '@shared/enums';

export abstract class IEmployeeTaskRepository {
  abstract findById(id: EntityId): Promise<EmployeeTask | null>;
  abstract findByEmployeeId(employeeId: EntityId): Promise<EmployeeTask[]>;
  abstract findByStatus(status: TaskStatus): Promise<EmployeeTask[]>;
  abstract findInProgressByEmployeeId(employeeId: EntityId): Promise<EmployeeTask | null>;
  abstract create(task: EmployeeTask): Promise<EmployeeTask>;
  abstract update(task: EmployeeTask): Promise<EmployeeTask>;
  abstract delete(id: EntityId): Promise<void>;
}