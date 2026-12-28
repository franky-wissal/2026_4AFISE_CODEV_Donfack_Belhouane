import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { TaskStatus } from '@shared/enums';
import type { TaskType } from '@shared/enums';

export class EmployeeTask {
  constructor(
    public readonly id: EntityId,
    public employeeId: EntityId,
    public type: TaskType,
    public roomId: EntityId | null,
    public status: TaskStatus,
    public dueDate: Date,
    public completedAt: Date | null,
    public description: string | null,
    public readonly createdAt: Date,
  ) {}

  complete(): void {
    this.status = 'COMPLETED';
    this.completedAt = new Date();
  }

  start(): void {
    this.status = 'IN_PROGRESS';
  }

  cancel(): void {
    this.status = 'CANCELLED';
  }
}

export interface EmployeeTaskProps {
  id?: EntityId;
  employeeId: EntityId;
  type: TaskType;
  roomId?: EntityId | null;
  status?: TaskStatus;
  dueDate: Date;
  completedAt?: Date | null;
  description?: string | null;
  createdAt?: Date;
}

export function createEmployeeTask(props: EmployeeTaskProps): EmployeeTask {
  // Checked at creation only: a task finished early must stay readable.
  if (props.completedAt && props.completedAt < props.dueDate) {
    throw new DomainValidationError('Task cannot be completed before due date');
  }
  return new EmployeeTask(
    props.id ?? crypto.randomUUID(),
    props.employeeId,
    props.type,
    props.roomId ?? null,
    props.status ?? 'PENDING',
    props.dueDate,
    props.completedAt ?? null,
    props.description ?? null,
    props.createdAt ?? new Date(),
  );
}