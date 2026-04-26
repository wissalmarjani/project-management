import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Post()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  create(@Body() payload: CreateNotificationDto) {
    return this.service.create(payload);
  }

  @Get()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  findAll() {
    return this.service.findAll();
  }
}
