import { Body, Controller, Get, Param, Patch, Post, Query, BadRequestException } from '@nestjs/common';
import { CreateEmployeeUseCase } from '@application/use-cases/employee/create-employee.use-case';
import { ListEmployeesUseCase } from '@application/use-cases/employee/list-employees.use-case';
import { GetEmployeeUseCase } from '@application/use-cases/employee/get-employee.use-case';
import { UpdateEmployeeUseCase } from '@application/use-cases/employee/update-employee.use-case';

@Controller('employees')
export class EmployeeController {
  constructor(
    private readonly createEmployeeUseCase: CreateEmployeeUseCase,
    private readonly listEmployeesUseCase: ListEmployeesUseCase,
    private readonly getEmployeeUseCase: GetEmployeeUseCase,
    private readonly updateEmployeeUseCase: UpdateEmployeeUseCase,
  ) {}

  @Get()
  async findAll(
    @Query('hotelId') hotelId?: string,
    @Query('role') role?: string,
    @Query('isActive') isActive?: string,
  ) {
    const employees = await this.listEmployeesUseCase.execute({ hotelId });
    return employees.filter((e: any) => {
      if (role && e.role !== role) return false;
      if (isActive !== undefined && e.isActive !== (isActive === 'true')) return false;
      return true;
    });
  }

  @Post()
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
    return this.getEmployeeUseCase.execute(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.updateEmployeeUseCase.execute({
      id,
      role: body.role,
      name: body.name,
      salary: body.salary,
      skill: body.skill,
      isActive: body.isActive,
    });
  }
}
