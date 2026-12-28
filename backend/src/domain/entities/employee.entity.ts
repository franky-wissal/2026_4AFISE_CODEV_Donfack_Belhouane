import { DomainValidationError } from '../errors/domain.error';
import type { EntityId } from '@shared/enums';
import type { EmployeeRole } from '@shared/enums';

export class Employee {
  constructor(
    public readonly id: EntityId,
    public hotelId: EntityId,
    public role: EmployeeRole,
    public name: string,
    public hireDate: Date,
    public salary: number,
    public skill: number,
    public fatigue: number,
    public performance: number,
    public isActive: boolean,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.skill < 0 || this.skill > 100) {
      throw new DomainValidationError('Skill must be between 0 and 100');
    }
    if (this.fatigue < 0 || this.fatigue > 100) {
      throw new DomainValidationError('Fatigue must be between 0 and 100');
    }
    if (this.performance < 0 || this.performance > 100) {
      throw new DomainValidationError('Performance must be between 0 and 100');
    }
    if (this.salary <= 0) {
      throw new DomainValidationError('Salary must be positive');
    }
  }

  canBeAssignedTask(): boolean {
    return this.isActive && this.fatigue < 90;
  }

  increaseFatigue(amount: number): void {
    this.fatigue = Math.min(100, this.fatigue + amount);
    this.updatedAt = new Date();
  }

  reduceFatigue(amount: number): void {
    this.fatigue = Math.max(0, this.fatigue - amount);
    this.updatedAt = new Date();
  }
}

export interface EmployeeProps {
  id?: EntityId;
  hotelId: EntityId;
  role: EmployeeRole;
  name: string;
  hireDate: Date;
  salary: number;
  skill?: number;
  fatigue?: number;
  performance?: number;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export function createEmployee(props: EmployeeProps): Employee {
  return new Employee(
    props.id ?? crypto.randomUUID(),
    props.hotelId,
    props.role,
    props.name,
    props.hireDate,
    props.salary,
    props.skill ?? 50,
    props.fatigue ?? 0,
    props.performance ?? 50,
    props.isActive ?? true,
    props.createdAt ?? new Date(),
    props.updatedAt ?? new Date(),
  );
}