import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { CreateEmployeeUseCase } from '@application/use-cases/employee/create-employee.use-case';

@Controller('employees')
export class EmployeeController {
  constructor(private readonly createEmployeeUseCase: CreateEmployeeUseCase) {}

  @Get()
  async findAll() {
    return { employees: [] };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return this.createEmployeeUseCase.execute({
      hotelId: body.hotelId,
      role: body.role,
      name: body.name,
      hireDate: new Date(body.hireDate),
      salary: body.salary,
      skill: body.skill,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return { id, name: 'Employee Placeholder' };
  }
}