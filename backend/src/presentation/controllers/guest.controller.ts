import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';

@Controller('guests')
export class GuestController {
  @Get()
  async findAll() {
    return { guests: [] };
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any) {
    return { id: 'guest-placeholder', ...body };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return { id, name: 'Guest Placeholder' };
  }
}