import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AssignTaskUseCase } from '@application/use-cases/employee/assign-task.use-case';
import { ListEmployeeTasksUseCase } from '@application/use-cases/employee/list-employee-tasks.use-case';
import { UpdateTaskUseCase } from '@application/use-cases/employee/update-task.use-case';

@Controller('employees/:employeeId/tasks')
export class EmployeeTaskController {
  constructor(
    private readonly assignTaskUseCase: AssignTaskUseCase,
    private readonly listEmployeeTasksUseCase: ListEmployeeTasksUseCase,
  ) {}

  @Post()
  async assign(@Param('employeeId') employeeId: string, @Body() body: any) {
    return this.assignTaskUseCase.execute({
      employeeId,
      type: body.type,
      roomId: body.roomId ?? null,
      dueDate: new Date(body.dueDate),
      description: body.description ?? null,
    });
  }

  @Get()
  async findAll(@Param('employeeId') employeeId: string, @Query('status') status?: string) {
    const tasks = await this.listEmployeeTasksUseCase.execute(employeeId);
    return status ? tasks.filter((t: any) => t.status === status) : tasks;
  }
}

@Controller('tasks')
export class TaskController {
  constructor(private readonly updateTaskUseCase: UpdateTaskUseCase) {}

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.updateTaskUseCase.execute({
      id,
      status: body.status,
      completedAt: body.completedAt,
    });
  }
}
