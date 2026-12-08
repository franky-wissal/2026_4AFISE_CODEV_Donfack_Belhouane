import type { EmployeeTask } from '../entities/employee-task.entity';
import type { EntityId } from '@shared/enums';
import type { TaskStatus } from '@shared/enums';

export interface IEmployeeTaskRepository {
  findById(id: EntityId): Promise<EmployeeTask | null>;
  findByEmployeeId(employeeId: EntityId): Promise<EmployeeTask[]>;
  findByStatus(status: TaskStatus): Promise<EmployeeTask[]>;
  findInProgressByEmployeeId(employeeId: EntityId): Promise<EmployeeTask | null>;
  create(task: EmployeeTask): Promise<EmployeeTask>;
  update(task: EmployeeTask): Promise<EmployeeTask>;
  delete(id: EntityId): Promise<void>;
}