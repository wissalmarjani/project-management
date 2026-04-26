import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateWorkloadDto } from './dto/create-workload.dto';
import { WorkloadService } from './workload.service';

@Controller('workload')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WorkloadController {
  constructor(private readonly service: WorkloadService) {}

  @Post()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  create(@Body() payload: CreateWorkloadDto) {
    return this.service.create(payload);
  }

  @Get()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  findAll() {
    return this.service.findAll();
  }
}
