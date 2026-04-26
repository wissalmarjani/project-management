import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { SprintsService } from './sprints.service';

@Controller('sprints')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SprintsController {
  constructor(private readonly service: SprintsService) {}

  @Post()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  create(@Body() payload: CreateSprintDto) {
    return this.service.create(payload);
  }

  @Get()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  findAll() {
    return this.service.findAll();
  }
}
