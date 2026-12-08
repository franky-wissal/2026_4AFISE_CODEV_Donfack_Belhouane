import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AssignTaskUseCase } from '@application/use-cases/employee/assign-task.use-case';
import { CompleteTaskUseCase } from '@application/use-cases/employee/complete-task.use-case';

@Controller('employees/:employeeId/tasks')
export class EmployeeTaskController {
  constructor(
    private readonly assignTaskUseCase: AssignTaskUseCase,
    private readonly completeTaskUseCase: CompleteTaskUseCase,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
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
  async findAll(@Param('employeeId') employeeId: string) {
    return { employeeId, tasks: [] };
  }
}

@Controller('tasks')
export class TaskController {
  constructor(private readonly completeTaskUseCase: CompleteTaskUseCase) {}

  @Post(':id/complete')
  @UseGuards(AuthGuard)
  async complete(@Param('id') id: string, @Body() body: any) {
    return this.completeTaskUseCase.execute({
      id,
      completedAt: body.completedAt ? new Date(body.completedAt) : undefined,
    });
  }
}