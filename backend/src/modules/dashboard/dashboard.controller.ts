import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import type { JwtUser } from 'src/common/types/jwt-user';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur, Role.Externe)
  overview(@Req() req: Request & { user: JwtUser }) {
    return this.dashboardService.getOverview(req.user);
  }
}
